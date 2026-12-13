import {Connector, useSubscription, useMqttState} from "mqtt-react-hooks";
import {useState} from "react";
import {useEventSubscription} from "./mqtt-react-hooks-util.js";

/*function MyComp() {
	let {message, connectionStatus, client}=useSubscription("localhost:1502/1/400001");
	let [writeValue, setWriteValue]=useState("");

	async function handleWriteClick() {
		client.publish("localhost:1502/1/400001",writeValue);
	}

	return (<div>
		Status: {String(connectionStatus)}<br/>
		Value: {message?.message}<br/>
		Write: <input type="string" value={writeValue} onChange={ev=>setWriteValue(ev.target.value)}/> 
		<button onClick={handleWriteClick}>Write</button>
	</div>);
}*/

function DeviceComp() {
	let {client}=useMqttState();
	let deviceSubscription=useSubscription("localhost:1502/1");
	let registerSubscription=useSubscription("localhost:1502/1/400001");
	let [writeData, setWriteData]=useState("");

	async function handleWriteClick() {
		console.log("writing: "+writeData);
		await client.publishAsync("localhost:1502/1/400001",writeData,{qos: 1});
	}

	return (
		<div>
			Device:
			{deviceSubscription.message && deviceSubscription.message.message}<br/>

			Register:
			{registerSubscription.message && registerSubscription.message.message}<br/>

			Write:
			<input type="text" value={writeData} onChange={ev=>setWriteData(ev.target.value)}/>
			<button onClick={handleWriteClick}>Write</button>
		</div>
	)
}

function MyComp() {
	//let deviceSubscription=useSubscription("localhost:1502/1");
//		Device: {JSON.stringify(deviceSubscription.message)}<br/>

	let mqttState=useMqttState();
	let deviceStatusSubscription=useSubscription("localhost:1502/1/status");
	let [connect,setConnect]=useState(false);
	useEventSubscription("localhost:1502/1/log",message=>{
		console.log(String(message));
	});

	return (<div>
		Mqtt Status: {mqttState.connectionStatus}<br/>
		Device Status: {deviceStatusSubscription.message?.message}<br/>
		Connect: <input type="checkbox" checked={connect} onChange={ev=>setConnect(ev.target.checked)}/><br/>
		{connect && <>
			<DeviceComp/>
		</>}
	</div>);
}

export default function App() {
	return (
		<Connector brokerUrl="ws://localhost:5173/tmmq">
			<MyComp />
		</Connector>
	)
}
