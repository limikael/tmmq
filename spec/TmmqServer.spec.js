import TmmqServer from "../src/server/TmmqServer.js";
import mqtt from "mqtt";

describe("TmmqServer",()=>{
	it("can be created",async ()=>{
		let tmmq=new TmmqServer();
		await tmmq.listen(8083);

		await new Promise(resolve=>{
			let client=mqtt.connect("http://localhost:8083");
			client.on("connect",()=>{
				console.log("client connected");
				client.subscribe("hello",()=>{
					console.log("subscribed");
					resolve();
				});
			});
		});
	});
});