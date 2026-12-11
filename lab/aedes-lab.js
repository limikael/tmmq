import {Aedes} from "aedes";
import {createServer} from "net";
import mqtt from "mqtt";

const aedes = await Aedes.createBroker();
let server=createServer(aedes.handle);

aedes.authorizeSubscribe = (client, subscription, callback) => {
  console.log('Authorization requested:', subscription.topic);

  setTimeout(() => {
    console.log('Allowing subscription:', subscription.topic);
    callback(null, subscription);
  }, 2000);
};

aedes.on("client",client=>{
	console.log("new client");
});

await new Promise(resolve=>{
	server.listen(8083,resolve);
});

let client=mqtt.connect("http://localhost:8083");
client.on("connect",()=>{
	console.log("client connected");
	client.subscribe("hello",()=>{
		console.log("subscribed");
	});
});

console.log("listening...");
