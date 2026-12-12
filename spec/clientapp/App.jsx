import {Connector, useSubscription} from "mqtt-react-hooks";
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
	let deviceSubscription=useSubscription("localhost:1502/1");

	return (
		<div>
			Device:<br/>
			{deviceSubscription.message && deviceSubscription.message.message && deviceSubscription.message.message}
		</div>
	)
}

function MyComp() {
	//let deviceSubscription=useSubscription("localhost:1502/1");
//		Device: {JSON.stringify(deviceSubscription.message)}<br/>

	let deviceStatusSubscription=useSubscription("localhost:1502/1/status");
	let [connect,setConnect]=useState(false);
	useEventSubscription("localhost:1502/1/log",message=>{
		console.log(String(message));
	});

	return (<div>
		Status: {deviceStatusSubscription.message?.message}<br/>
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
