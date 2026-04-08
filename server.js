const express=require("express");
const http=require("http");
const bodyParser=require("body-parser");
const {Server}=require("socket.io");
const {WebcastPushConnection}=require("tiktok-live-connector");
const db=require("./db");

const app=express();
const server=http.createServer(app);
const io=new Server(server);

app.use(bodyParser.json());
app.use(express.static("public"));

let tiktokLive=null;

// CONNECT TIKTOK
app.post("/connect-live",(req,res) => {

	const username=req.body.username;

	tiktokLive=new WebcastPushConnection(username);

	tiktokLive.connect()
		.then(() => {

			console.log("Connected TikTok");

			tiktokLive.on("chat",(data) => {

				io.emit("comment",{
					userId: data.uniqueId,
					nickname: data.nickname,
					comment: data.comment,
					avatar: data.profilePictureUrl
				});

			});

			res.json({success: true});

		})
		.catch(err => {
			res.json({success: false,error: err});
		});

});

// CREATE ORDER
app.post("/create-order",(req,res) => {

	const data=req.body;

	db.query(`
        INSERT INTO orders
        (user_id,nickname,avatar,comment,price)
        VALUES (?,?,?,?,?)
    `,[
		data.userId,
		data.nickname,
		data.avatar,
		data.comment,
		data.price||0
	],(err,result) => {

		if(err) {
			return res.status(500).json(err);
		}

		io.emit("new-order",data);

		res.json({
			success: true
		});

	});

});

// STATS
app.get("/stats",(req,res) => {

	db.query(`
        SELECT 
            nickname,
            COUNT(*) totalOrders,
            SUM(price) totalIncome
        FROM orders
        GROUP BY user_id
        ORDER BY totalOrders DESC
    `,(err,rows) => {

		res.json(rows);

	});

});

// TOTAL INCOME
app.get("/income",(req,res) => {

	db.query(`
        SELECT 
            SUM(price) totalIncome
        FROM orders
    `,(err,rows) => {

		res.json(rows[0]);

	});

});

server.listen(3000,() => {
	console.log("Running http://localhost:3000");
});