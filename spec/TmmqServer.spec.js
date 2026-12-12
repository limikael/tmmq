import TmmqServer from "../src/server/TmmqServer.js";
import mqtt from "mqtt";
import ModbusRTU from "modbus-serial";

describe("TmmqServer",()=>{
	it("can be created",async ()=>{
		let handlers={
			getHoldingRegister: (addr, unitId)=>{
				//console.log("unit: "+unitId);
				return 1234;
			}
		};

		let modbusServer=new ModbusRTU.ServerTCP(handlers,{port: 8502});

		/*let modbusClient=new ModbusRTU();
		modbusClient.setID(12);
		await modbusClient.connectTCP("localhost",{port: 8502});
		let res=await modbusClient.readHoldingRegisters(1,1);
		console.log(res);*/

		let tmmq=new TmmqServer();
		await tmmq.listen(8083);

		await new Promise(resolve=>{
			let client=mqtt.connect("http://localhost:8083");
			client.on("connect",()=>{
				console.log("client connected");
				client.subscribe("localhost:8502/1/400001",()=>{
					console.log("subscribed");
				});
			});

			client.on("message",(topic,message)=>{
				expect(String(message)).toEqual("1234");
				resolve();
			});
		});
	});
});