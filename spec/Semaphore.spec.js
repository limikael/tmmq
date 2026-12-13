import Semaphore from "../src/utils/Semaphore.js";

describe("Semaphore",()=>{
	it("can mutually exclude",async ()=>{
		let s=new Semaphore();
		let messages=[];

		s.critical(async ()=>{
			messages.push("start 1");
			await new Promise(resolve=>setTimeout(resolve,100));
			messages.push("end 1");
		});

		s.critical(async ()=>{
			messages.push("start 2");
			await new Promise(resolve=>setTimeout(resolve,100));
			messages.push("end 2");
		});

		let v=await s.critical(async ()=>{
			messages.push("start 3");
			await new Promise(resolve=>setTimeout(resolve,100));
			messages.push("end 3");
			return 123;
		});

		expect(v).toEqual(123);

		await s.critical(async ()=>{});
		expect(messages).toEqual([ 'start 1', 'end 1', 'start 2', 'end 2', 'start 3', 'end 3' ]);
	});
});