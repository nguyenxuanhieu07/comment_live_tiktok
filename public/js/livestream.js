const socket=io();

function connectLive() {

	const username=document.getElementById("username").value;

	fetch("/connect-live",{
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify({username})
	});

}

socket.on("comment",(data) => {

	let li=document.createElement("li");

	li.innerHTML=`
        <img src="${data.avatar}" width="30">
        ${data.nickname}: ${data.comment}
    `;

	li.onclick=() => createOrder(data);

	document.getElementById("comments").prepend(li);

});

function createOrder(data) {

	data.price=100000;

	fetch("/create-order",{
		method: "POST",
		headers: {
			"Content-Type": "application/json"
		},
		body: JSON.stringify(data)
	});

}