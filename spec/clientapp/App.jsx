import {Connector, useSubscription} from "mqtt-react-hooks";
import {useState} from "react";

function MyComp() {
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
}

export default function App() {
	return (
		<Connector brokerUrl="ws://localhost:5173/tmmq">
			<MyComp />
		</Connector>
	)
}
