const mysql=require("mysql2");

const db=mysql.createConnection({
	host: "localhost",
	user: "root",
	password: "",
	database: "tiktok_live_app"
});

db.connect(err => {
	if(err) {
		console.log(err);
		return;
	}

	console.log("✅ MySQL Connected");
});

module.exports=db;