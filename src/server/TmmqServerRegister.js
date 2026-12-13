import {parseTopic} from "./tmmq-server-util.js";
import {aedesPublishAsync} from "../utils/aedes-util.js";

export default class TmmqServerRegister extends EventTarget {
	constructor(server, device, topic) {
		super();

		this.server=server;
		this.device=device;
		this.topic=topic;
		this.parsedTopic=parseTopic(this.topic);
		this.refcount=0;
		this.refreshTimeout=setTimeout(this.handleRefreshTimeout,100);
		this.device.ref();
		this.updateDisposeTimeout();
		this.publishedValue="";
	}

	async write(data) {
		let address=Number(this.parsedTopic.register);
		if (address>=400001) {
			await this.device.critical(async ()=>{
				await this.device.modbusClient.writeRegister(address-400001,String(Number(data)));
				let res=await this.device.modbusClient.readHoldingRegisters(address-400001,1);
				this.publishedValue=String(res.data[0]);
			});
		}
	}

	handleRefreshTimeout=async ()=>{
		this.refreshTimeout=null;

		if (this.device.status=="connected" &&
				this.device.modbusClient.isOpen) {
			await this.refresh();
		}

		if (!this.closed) {
			//console.log("setting new refersh tieout");
			this.refreshTimeout=setTimeout(this.handleRefreshTimeout,100);
		}
	}

	async refresh() {
		//console.log("refersh...");
		try {
			let address=Number(this.parsedTopic.register);
			if (address>=400001) {
				//console.log("- reading holding reg");
				let res=await this.device.critical(async ()=>{
					return await this.device.modbusClient.readHoldingRegisters(address-400001,1);
				});
				//console.log("+ holding regs read");

				let newValue=String(res.data[0]);
				if (newValue!==this.publishedValue) {
					this.publishedValue=newValue
					await aedesPublishAsync(this.server.aedes,{
						topic: this.topic,
						payload: newValue,
		 				retain: true
		 			});
				}
			}
		}

		catch (e) {
			await this.device.log("Error refreshing register: "+e.message);
		}
	}

	ref() {
		this.refcount++;
		//this.device.ref();
		//console.log("ref, count="+this.refcount);
		this.updateDisposeTimeout();
	}

	unref() {
		this.refcount--;
		//this.device.unref();
		//console.log("unref, count="+this.refcount);
		this.updateDisposeTimeout();
	}

	updateDisposeTimeout() {
		if (this.disposeTimeout) {
			clearTimeout(this.disposeTimeout);
			this.disposeTimeout=null;
		}

		if (!this.refcount)
			this.disposeTimeout=setTimeout(this.handleDisposeTimeout,1000);
	}

	handleDisposeTimeout=async ()=>{
		await this.close();
	}

	async close() {
		if (this.refreshTimeout) {
			clearTimeout(this.refreshTimeout);
			this.refreshTimeout=null;
		}
		this.closed=true;
		this.dispatchEvent(new Event("close"));
		this.device.unref();
	}
}
