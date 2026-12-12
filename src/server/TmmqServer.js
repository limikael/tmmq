import {Aedes} from "aedes";
import {createServer} from "net";
import {ResolvablePromise, pathSplit} from "../utils/js-util.js";
import ModbusRTU from "modbus-serial";
import TmmqServerRegister from "./TmmqServerRegister.js";
import TmmqServerDevice from "./TmmqServerDevice.js";
import {aedesAttachToHttpServer} from "../utils/aedes-util.js";
import {parseTopic} from "./tmmq-server-util.js";

export default class TmmqServer {
	constructor({pathname}={}) {
		this.pathname=pathname;
		if (!this.pathname)
			this.pathname="/";

		this.registers=[];
		this.devices=[];
		this.aedes=new Aedes();
		this.aedes.authorizeSubscribe=this.handleAuthorizeSubscribe;
	}

	handleAuthorizeSubscribe=async (client, subscription, callback)=>{
		try {
			let topic=parseTopic(subscription.topic);
			switch (topic.type) {
				case "device":
				    let device=this.aquireDeviceByTopic(topic.deviceTopic);
				    await device.connectAttemptPromise;
				    callback(null, subscription);
					break;

				case "log":
				case "status":
				    callback(null, subscription);
					break;

				case "register":
					/*
						console.log(topic);
						let register=this.aquireRegisterByTopic(subscription.topic);
						await register.initPromise;
					*/

				default:
					throw new Error("Topic not understood: "+subscription.topic);
			}
		}

		catch (e) {
			console.log("**** unexpected authorize subscribe error: "+e.message);
			callback(null, null);
		}
	}

	aquireDeviceByTopic(topic) {
		if (!this.devices[topic])
			this.devices[topic]=new TmmqServerDevice(this, topic);

		return this.devices[topic];
	}

	aquireRegisterByTopic(topic) {
		if (!this.registers[topic])
			this.registers[topic]=new TmmqServerRegister(this, topic);

		return this.registers[topic];
	}

	async listen(port) {
		await this.aedes.listen();
		this.server=createServer(this.aedes.handle);
		await new Promise(resolve=>{
			this.server.listen(port,resolve);
		});
	}

	async attachToHttpServer(httpServer) {
		await this.aedes.listen();
		this.wss=await aedesAttachToHttpServer(this.aedes,httpServer,{
			pathname: this.pathname
		});
	}
}
