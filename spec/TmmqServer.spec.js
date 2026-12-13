import TmmqServer from "../src/server/TmmqServer.js";
import mqtt from "mqtt";
import ModbusRTU from "modbus-serial";
import {awaitEvent} from "../src/utils/js-util.js";
import { promisify } from "node:util";

/*let modbusClient=new ModbusRTU();
modbusClient.setID(12);
await modbusClient.connectTCP("localhost",{port: 8502});
let res=await modbusClient.readHoldingRegisters(1,1);
console.log(res);*/

describe("TmmqServer",()=>{
	it("can subscribe to a device",async ()=>{
		let handlers={
		    readDeviceIdentification: (addr) => {
		        return {
		            0x00: "MyManufacturer",
		            0x01: "MyProductCode",
		            0x02: "1.0.0",
		            0x03: "https://example.com",
		            0x04: "My Product",
		            0x05: "My Model"
		        };
		    }
		};

		let modbusServer=new ModbusRTU.ServerTCP(handlers,{port: 8502});
		await awaitEvent(modbusServer,"initialized",{rejectOn: "serverError"});

		let tmmq=new TmmqServer();
		await tmmq.listen(8083);

		let allMessages="";
		let messageCount=0;
		let client=await new Promise(async (resolve, reject)=>{
			let client=mqtt.connect("http://localhost:8083");

			client.on("message",(topic, message)=>{
				allMessages+="message on "+topic+": "+String(message)+"\n";
				messageCount++;
				//console.log("message on "+topic+": "+String(message));

				if (messageCount==4)
					resolve(client);
			});

			client.on("connect",async ()=>{
				try {
					await client.subscribeAsync("localhost:8502/1/log");
					await client.subscribeAsync("localhost:8502/1/status");
					await client.subscribeAsync("localhost:8502/1");
					//console.log("subscribed...");
				}

				catch (e) {
					reject(e);
				}
			});
		});

		expect(allMessages).toContain("Connecting to modbus device");
		expect(allMessages).toContain("connecting");
		expect(allMessages).toContain("connected");

		client.end();
		await tmmq.close();
		await promisify(modbusServer.close.bind(modbusServer))();
	});

	it("can use registers",async ()=>{
		let handlers={
			getHoldingRegister: (addr, unitId)=>{
				//console.log("unit: "+unitId);
				return 1234;
			}
		};

		let modbusServer=new ModbusRTU.ServerTCP(handlers,{port: 8502});
		await awaitEvent(modbusServer,"initialized",{rejectOn: "serverError"});

		let tmmq=new TmmqServer();
		await tmmq.listen(8083);

		let client=await new Promise(resolve=>{
			let client=mqtt.connect("http://localhost:8083");
			client.on("connect",async ()=>{
				await client.subscribeAsync("localhost:8502/1/log");
				await client.subscribeAsync("localhost:8502/1");
				//await client.subscribeAsync("localhost:8502/1/400001");

				//console.log("client connected");
				resolve(client);
			});

			client.on("message",(topic,message)=>{
				//console.log("["+topic+"] "+String(message));
				//expect(String(message)).toEqual("1234");
			});
		});

		client.end();
		await tmmq.close();
		await promisify(modbusServer.close.bind(modbusServer))();
	});
});