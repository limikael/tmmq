import {Aedes} from "aedes";
import {createServer} from "net";
import {WebSocketServer, createWebSocketStream} from "ws";
import {ResolvablePromise, pathSplit} from "../utils/js-util.js";
import ModbusRTU from "modbus-serial";
import TmmqServerRegister from "./TmmqServerRegister.js";

export default class TmmqServer {
	constructor({pathname}={}) {
		this.pathname=pathname;
		if (!this.pathname)
			this.pathname="/";

		this.initPromise=this.init();
		this.registers=[];
	}

	async listen(port) {
		await this.initPromise;

		this.server=createServer(this.aedes.handle);
		await new Promise(resolve=>{
			this.server.listen(port,resolve);
		});
	}

	async init() {
		this.aedes=await Aedes.createBroker();
		this.aedes.authorizeSubscribe=this.handleAuthorizeSubscribe;
		//this.aedes.authorizePublish=this.handleAuthorizePublish;
		//this.aedes.on("publish",this.handlePublish);
	}

	/*handleAuthorizePublish=async (client, packet, callback)=>{
		console.log("authorize publish...");
	}

	handlePublish=async (packet, client)=>{
		if (!client)
			return;

		console.log("*** handle clien publish, topic="+packet.topic);
	}*/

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

	async attachToHttpServer(httpServer) {
		await this.initPromise;
		const wss=new WebSocketServer({noServer: true});

		const onUpgrade = (req, socket, head) => {
			//console.log("on upgrade...");
			const pathname = new URL(req.url, "http://localhost").pathname;
			//console.log("upgrade, pathname="+pathname);

			if (pathname !== this.pathname) return;

			wss.handleUpgrade(req, socket, head, ws => {
				this.aedes.handle(createWebSocketStream(ws), req);
			});
		};

		httpServer.on("upgrade", onUpgrade);

		/*return () => {
			console.log("closing...");
			httpServer.off("upgrade", onUpgrade);
			wss.close();
		};*/
	}
}
