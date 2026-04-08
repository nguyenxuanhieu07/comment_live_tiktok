const socket=io();

const commentsEl=document.getElementById("comments");
const ordersEl=document.getElementById("orders");
const usersEl=document.getElementById("users");

socket.on("comment",data => {
	console.log(data.avatar)
	let li=document.createElement("li");
	//li.innerText=data.nickname+": "+data.comment;
	li.innerHTML=`
        <img src="${data.avatar}" width="30" />
        <b>${data.nickname}</b>: ${data.comment}
    `;

	li.onclick=() => createOrder(data);

	commentsEl.prepend(li);
});

socket.on("order",order => {
	let li=document.createElement("li");
	li.innerText=order.name+" - "+order.comment;

	ordersEl.prepend(li);
});

socket.on("users",users => {
	usersEl.innerHTML="";
	Object.values(users).forEach(u => {
		let li=document.createElement("li");
		li.innerText=u;
		usersEl.appendChild(li);
	});
});

function createOrder(data) {
	fetch("/create-order",{
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify(data)
	});
}

function addCommentToUI(data) {
	let li=document.createElement("li");

	li.innerHTML=`
        <img src="${data.avatar}" width="30" />
        <b>${data.nickname}</b>: ${data.comment}
    `;

	commentsEl.prepend(li);
}
