const express=require('express');
const http=require('http');
const {Server}=require('socket.io');
const cors=require('cors');
const {WebcastPushConnection}=require('tiktok-live-connector');
const app=express();
app.use(cors());
app.use(express.json());
app.use(express.static('client'));

const server=http.createServer(app);
const io=new Server(server,{
	cors: {origin: "*"}
});

const escpos=require('escpos');
escpos.Network=require('escpos-network');

// ====== DATA DEMO (RAM) ======
let comments=[];
let orders=[];

// ====== TIKTOK LIVE ======
const tiktokUsername="realpewpew"; // sửa ở đây

const tiktokLive=new WebcastPushConnection(tiktokUsername);

tiktokLive.connect().then(() => {
	console.log("✅ Connected TikTok LIVE");
}).catch(err => {
	console.log("❌ TikTok connect error:",err);
});

// nhận comment
tiktokLive.on('chat',data => {
	const comment={
		id: Date.now(),
		userId: data.userId,
		name: data.nickname,
		avatar: data.profilePictureUrl,
		comment: data.comment,
		status: "new"
	};

	comments.unshift(comment);

	// gửi realtime về client
	io.emit('new_comment',comment);

	console.log("💬",comment.name,":",comment.comment);
});

// ====== SOCKET ======
io.on('connection',(socket) => {
	console.log("Client connected");

	socket.emit('init_comments',comments);

	socket.on('create_order',(commentId) => {
		const cmt=comments.find(c => c.id===commentId);
		if(!cmt) return;

		// ❌ đã tạo đơn rồi thì không cho tạo nữa
		if(cmt.status==="ordered") {
			return;
		}

		// parse đơn
		const parsed=parseOrder(cmt.comment);

		const order={
			id: Date.now()+Math.floor(Math.random()*10000),
			commentId,
			name: cmt.name,
			items: parsed?.items||[],
			total: parsed?.totalAmount||0
		};

		orders.push(order);

		// ✅ cập nhật trạng thái
		cmt.status="ordered";

		// 🖨 in hóa đơn
		//printOrder(order);

		io.emit('order_created',{
			commentId,
			order
		});
	});
});
function parseOrder(text) {
	if(!text) return null;

	// chuẩn hóa text
	text=text.toLowerCase();

	// regex bắt: số lượng + tên + giá
	const regex=/(\d+)?\s*([a-zA-Zà-ỹ\s]+?)\s*(\d[\d.,]*\s*(k|K)?)/g;

	let match;
	const items=[];

	while((match=regex.exec(text))!==null) {
		let qty=parseInt(match[1])||1;
		let name=match[2].trim();
		let priceRaw=match[3];

		// xử lý giá
		let price=priceRaw
			.replace(/[^\d]/g,''); // bỏ ký tự

		price=parseInt(price);

		if(priceRaw.toLowerCase().includes('k')) {
			price*=1000;
		}

		items.push({
			name,
			qty,
			price,
			total: qty*price
		});
	}

	const totalAmount=items.reduce((sum,i) => sum+i.total,0);

	return {
		items,
		totalAmount
	};
}
function printOrder(order) {
	const device=new escpos.Network('192.168.1.100'); // IP máy in
	const printer=new escpos.Printer(device);

	device.open(() => {
		printer
			.align('CT')
			.text('*** DON HANG ***')
			.text('------------------')
			.align('LT');

		order.items.forEach(i => {
			printer.text(`${i.name} x${i.qty} - ${i.price}`);
		});

		printer.text('------------------');
		printer.text('Tong: '+order.total+'đ');

		printer.cut();
		printer.close();
	});
}

// ====== RUN SERVER ======
server.listen(3000,'0.0.0.0',() => {
	console.log("🚀 Server chạy");
});