import ModbusRTU from "modbus-serial";

export default class TmmqServerRegister {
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
