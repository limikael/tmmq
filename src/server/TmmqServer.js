import {Aedes} from "aedes";
import {createServer} from "net";
import {WebSocketServer, createWebSocketStream} from "ws";
import {ResolvablePromise, pathSplit} from "../utils/js-util.js";
import ModbusRTU from "modbus-serial";

class TmmqServerRegister {
	constructor(server, topic) {
		this.server=server;
		this.topic=topic;
		this.initPromise=this.init();
	}

	async publish(value) {
		value=String(value);
		if (value===this.publishedValue)
			return;

		await new Promise((resolve, reject)=>{
			this.server.aedes.publish({
				topic: this.topic,
				payload: String(value),
				retain: true
			},err=>{
				if (err)
					reject(err);

				else
					resolve();
			});
		});

		this.publishedValue=value;
	}

	async init() {
		let endpoint=this.server.parseTopic(this.topic);
		this.address=Number(endpoint.address);
		console.log("init reg: "+JSON.stringify(endpoint));
		this.modbusClient=new ModbusRTU();
		await this.modbusClient.connectTCP(endpoint.host,{port: endpoint.port});
		this.modbusClient.setID(endpoint.deviceId);
		console.log("connected to remote modbus");

		await this.refresh();
		console.log("register initialized...");

		this.refreshTimeout=setTimeout(this.handleRefreshTimout,1000);
	}

	handleRefreshTimout=async ()=>{
		console.log("refresh timeout...");
		await this.refresh();
		this.refreshTimeout=setTimeout(this.handleRefreshTimout,1000);
	}

	async refresh() {
		let value;

		if (this.address>=400001) {
			let holdingRegisterAddress=this.address-400001;
			let res=await this.modbusClient.readHoldingRegisters(holdingRegisterAddress,1);
			console.log("read holding reg: "+JSON.stringify(res));
			value=res.data[0];
		}

		await this.publish(value);
	}
}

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
