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
		//this.aedes.authorizeSubscribe=this.handleAuthorizeSubscribe;
		this.aedes.on("subscribe",this.handleSubscribe);
		this.aedes.on("unsubscribe",this.handleUnsubscribe);
		this.aedes.authorizePublish=this.handleAuthorizePublish;
	}

	handleAuthorizePublish=async (client, packet, callback)=>{
	    if (!client)
    	    return callback(null);

    	try {
	    	let topic=parseTopic(packet.topic);
			switch (topic.type) {
				case "register":
				    let register=this.aquireRegisterByTopic(topic.registerTopic);
				    let device=this.aquireDeviceByTopic(topic.deviceTopic);
				    try {
					    await register.write(packet.payload);
				    }

				    catch (e) {
				    	await device.log("Error writing register: "+e.message)
				    }
				    packet.payload=Buffer.from(register.publishedValue);
					break;
			}

	    	callback(null);
    	}

    	catch (e) {
    		console.log("publish error... ",e);
    		callback(e);
    	}
	}

	handleSubscribe=(subscriptions, client)=>{
	    for (let subscription of subscriptions) {
	        //console.log(client.id, "subscribed to", subscription.topic);

			let topic=parseTopic(subscription.topic);
			switch (topic.type) {
				case "device":
				    let device=this.aquireDeviceByTopic(topic.deviceTopic);
				    device.ref();
					break;

				case "register":
				    let register=this.aquireRegisterByTopic(topic.registerTopic);
				    register.ref();
					break;

				case "log":
				case "status":
					break;

				default:
			}
	    }
	}

	handleUnsubscribe=(unsubscriptions, client)=>{
	    for (let topicString of unsubscriptions) {
	        //console.log(client.id, "unsubscribed from", topicString);

			let topic=parseTopic(topicString);
			switch (topic.type) {
				case "device":
				    let device=this.aquireDeviceByTopic(topic.deviceTopic);
				    device.unref();
					break;

				case "register":
				    let register=this.aquireRegisterByTopic(topic.registerTopic);
				    register.unref();
					break;

				case "log":
				case "status":
					break;

				default:
			}
	    }
	}

	aquireDeviceByTopic(topic) {
		if (!this.devices[topic]) {
			//console.log("creating new device");
			let device=new TmmqServerDevice(this, topic);
			device.addEventListener("close",ev=>{
				//console.log("device done: "+topic);
				delete this.devices[topic];
			});

			this.devices[topic]=device;
		}

		return this.devices[topic];
	}

	aquireRegisterByTopic(topicString) {
		//console.log("register topic: "+topicString);
		let topic=parseTopic(topicString);

		if (!this.registers[topicString]) {
			let device=this.aquireDeviceByTopic(topic.deviceTopic);
			let register=new TmmqServerRegister(this,device,topicString);
			register.addEventListener("close",ev=>{
				//console.log("reg done: "+topicString);
				delete this.registers[topicString];
			});
			this.registers[topicString]=register;
		}

		return this.registers[topicString];
	}

	async listen(port) {
		await this.aedes.listen();
		this.server=createServer(this.aedes.handle);
		await new Promise((resolve, reject)=>{
			this.server.once("error", reject);
			this.server.listen(port,()=>{
				this.server.removeListener("error", reject);
				resolve();
			});
		});
	}

	async attachToHttpServer(httpServer) {
		await this.aedes.listen();
		this.wss=await aedesAttachToHttpServer(this.aedes,httpServer,{
			pathname: this.pathname
		});
	}

	async close() {
		if (this.server) {
			await new Promise((resolve, reject)=>{
				this.server.close(err=>{
					if (err)
						reject(err);

					resolve();
				});
			})
		}
	}
}
