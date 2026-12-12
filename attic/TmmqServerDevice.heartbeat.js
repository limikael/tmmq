import ModbusRTU from "modbus-serial";
import {parseTopic} from "./tmmq-server-util.js";
import {aedesPublishAsync} from "../utils/aedes-util.js";

export default class TmmqServerDevice {
	constructor(server, topic) {
		this.server=server;
		this.topic=topic;
		this.parsedTopic=parseTopic(this.topic);
		this.modbusClient=new ModbusRTU();
		this.modbusClient.setID(this.parsedTopic.deviceId);
		this.connectAttemptPromise=this.connectAttempt();
		this.closed=false;

		this.modbusClient.on("error",err=>{
			console.log("modbus error: ",err);
		});

		this.modbusClient.on("close",async ()=>{
			await this.log("Connection closed by modbus server...");
			await this.initializeConnectRetry();
		});

		this.heartbeatTimeout=setTimeout(this.handleHeartbeat,1000);
	}

	handleHeartbeat=async ()=>{
		this.heartbeatTimeout=null;
		console.log("heartbeat...");

		/*try {
			await this.log("heartbeat");
			if (this.modbusClient.isOpen) {
				let info=await this.modbusClient.readDeviceIdentification();
				console.log(info);
			}
		}

		catch (e) {
			console.log("heartbeat failed: "+e.message);
			await this.log("heartbeat failed: "+e.message);
		}*/

		this.heartbeatTimeout=setTimeout(this.handleHeartbeat,1000);
	}

	async connectAttempt() {
		try {
			await this.log("Connecting to modbus device...");
			await this.setStatus("connecting");

			await this.modbusClient.connectTCP(this.parsedTopic.host,{port: this.parsedTopic.port});
			let info=await this.modbusClient.readDeviceIdentification(1, 0);
			let payload={
				VendorName: info.data[0],
				ProductCode: info.data[1],
				MajorMinorRevision: info.data[2],
				VendorUrl: info.data[3],
				ProductName: info.data[4],
				ModelName: info.data[5],
				UserApplicationName: info.data[6],
			};

			await aedesPublishAsync(this.server.aedes,{
				topic: this.topic,
				payload: JSON.stringify(payload,null,2),
 				retain: true
 			});

			await this.log("Connected to modbus device...");
			await this.setStatus("connected");
		}

		catch (e) {
			console.log("modbus connection failed: "+e.message);
			await this.log("Modbus connection failed: "+e.message);
			await this.initializeConnectRetry();
		}
	}

	async initializeConnectRetry() {
		await this.setStatus("wait");
		if (this.connectRetryTimeout) {
			clearTimeout(this.connectRetryTimeout);
			this.connectRetryTimeout=null;
		}

		await this.log("Waiting to reconnect...");
		this.connectRetryTimeout=setTimeout(async ()=>{
			await this.connectAttempt();
		},5000);
	}

	async setStatus(status) {
		this.status=status;
		await aedesPublishAsync(this.server.aedes,{
			topic: `${this.topic}/status`,
			payload: String(status),
			retain: true
		});
	}

	async log(message) {
		await aedesPublishAsync(this.server.aedes,{
			topic: `${this.topic}/log`,
			payload: String(message),
			retain: false
		});
	}

	close() {
		if (this.connectRetryTimeout) {
			clearTimeout(this.connectRetryTimeout);
			this.connectRetryTimeout=null;
		}

		if (this.heartbeatTimeout) {
			clearTimeout(this.heartbeatTimeout);
			this.heartbeatTimeout=null;
		}

		closed=true;
	}
}
