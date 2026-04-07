const express=require("express");
const http=require("http");
const {Server}=require("socket.io");
const bodyParser=require("body-parser");
const {WebcastPushConnection}=require("tiktok-live-connector");

const app=express();
const server=http.createServer(app);
const io=new Server(server);

app.use(bodyParser.json());
app.use(express.static("public"));

// 🔥 USERNAME TIKTOK
const tiktokUsername="realpewpew";

// 🔥 DATA
let users={};
let orders=[];
let allComments=[];

// 🔥 BIẾN CHỐNG BLOCK
let tiktokLive=null;
let isConnecting=false;
let retryTimeout=null;
let retryCount=0;

// =======================
// 🚀 TẠO KẾT NỐI
// =======================
function createConnection() {
	tiktokLive=new WebcastPushConnection(tiktokUsername,{
		requestPollingIntervalMs: 5000
	});

	// 📥 Nhận comment realtime
	tiktokLive.on("chat",data => {
		const commentData={
			userId: data.uniqueId,
			nickname: data.nickname,
			comment: data.comment,
			avatar: data.profilePictureUrl
		};

		allComments.push(commentData);

		io.emit("comment",commentData);
	});

	// ❌ Mất kết nối
	tiktokLive.on("disconnected",() => {
		console.log("⚠️ Mất kết nối TikTok");
		scheduleReconnect("disconnect");
	});
}

// =======================
// 🔌 CONNECT
// =======================
async function connectLive() {
	if(isConnecting) return;
	isConnecting=true;

	try {
		console.log("🔌 Đang kết nối TikTok...");
		await tiktokLive.connect();

		console.log("✅ KẾT NỐI THÀNH CÔNG");
		retryCount=0;

	} catch(err) {
		console.log("❌ Lỗi:",err.toString());
		handleError(err);
	} finally {
		isConnecting=false;
	}
}

// =======================
// ⚠️ HANDLE ERROR
// =======================
function handleError(err) {
	const msg=err.toString();

	// 🚫 BỊ BLOCK
	if(msg.includes("rate_limit")) {
		console.log("🚫 Bị BLOCK → nghỉ 30 phút");
		return scheduleReconnect("block",1800000);
	}

	// 📴 CHƯA LIVE
	if(msg.includes("LIVE_NOT_FOUND")||msg.includes("USER_OFFLINE")) {
		console.log("📴 Chưa live → đợi 2 phút");
		return scheduleReconnect("not_live",120000);
	}

	// 🔁 LỖI KHÁC → tăng delay
	retryCount++;
	let delay=Math.min(60000*retryCount,300000);

	console.log(`🔁 Retry sau ${delay/1000}s`);
	scheduleReconnect("retry",delay);
}

// =======================
// 🔄 RECONNECT
// =======================
function scheduleReconnect(type,delay=60000) {
	clearTimeout(retryTimeout);

	retryTimeout=setTimeout(() => {
		console.log(`🔄 Reconnect (${type})`);
		createConnection();
		connectLive();
	},delay);
}

// =======================
// 📱 SOCKET CLIENT
// =======================
io.on("connection",(socket) => {
	console.log("📱 Client kết nối");

	// gửi lại comment cũ
	socket.emit("oldComments",allComments);

	socket.on("disconnect",() => {
		console.log("❌ Client ngắt");
	});
});

// =======================
// 🛒 API TẠO ĐƠN
// =======================
app.post("/create-order",(req,res) => {
	const data=req.body;

	const order={
		userId: data.userId,
		name: data.nickname,
		comment: data.comment,
		avatar: data.avatar,
		time: new Date()
	};

	orders.push(order);

	if(!users[data.userId]) {
		users[data.userId]=data.nickname;
	}

	io.emit("order",order);
	io.emit("users",users);

	// 🖨️ Giả lập in
	console.log("🖨️ IN ĐƠN:",order);

	res.json({success: true});
});

// =======================
// 🚀 START SERVER
// =======================
server.listen(3000,() => {
	console.log("🚀 Server chạy tại http://localhost:3000");
});

// =======================
// ▶️ START TIKTOK
// =======================
createConnection();
connectLive();