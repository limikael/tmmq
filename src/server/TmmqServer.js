import {Aedes} from "aedes";
import {createServer} from "net";
import {ResolvablePromise, pathSplit} from "../utils/js-util.js";
import ModbusRTU from "modbus-serial";
import TmmqServerRegister from "./TmmqServerRegister.js";
import {aedesAttachToHttpServer} from "../utils/aedes-util.js";

export default class TmmqServer {
	constructor({pathname}={}) {
		this.pathname=pathname;
		if (!this.pathname)
			this.pathname="/";

		this.registers=[];
		this.aedes=new Aedes();
		this.aedes.authorizeSubscribe=this.handleAuthorizeSubscribe;
	}

	handleAuthorizeSubscribe=async (client, subscription, callback)=>{
		let register=this.aquireRegisterByTopic(subscription.topic);
		await register.initPromise;
	    callback(null, subscription);
	}

	parseTopic(topic) {
		let parts=pathSplit(topic);
		let [host,port]=parts[0].split(":");
		if (!port)
			port=502;

		return ({
			host: host,
			port: port,
			deviceId: parts[1],
			address: parts[2]
		});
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
