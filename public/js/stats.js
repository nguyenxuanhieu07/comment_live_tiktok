fetch("/income")
	.then(res => res.json())
	.then(data => {

		document.getElementById("income").innerHTML=
			"Tổng thu nhập: "+data.totalIncome;

	});

fetch("/stats")
	.then(res => res.json())
	.then(data => {

		data.forEach(item => {

			let li=document.createElement("li");

			li.innerHTML=`
            ${item.nickname}
            - ${item.totalOrders} đơn
            - ${item.totalIncome} VNĐ
        `;

			document.getElementById("statsList").appendChild(li);

		});

	});