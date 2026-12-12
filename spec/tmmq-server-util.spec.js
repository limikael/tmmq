import {parseTopic} from "../src/server/tmmq-server-util.js";

describe("tmmq-server-util",()=>{
	it("can parse topics",async ()=>{
		let topic;

		topic=parseTopic("/192.168.5.1:502/1/40001");
		//console.log(topic);

		topic=parseTopic("//192.168.5.1:502/1/");
		//console.log(topic);
	});
});