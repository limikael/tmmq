import {Connector, useSubscription} from "mqtt-react-hooks";

function MyComp() {
	let {message, connectionStatus}=useSubscription("hello/world");

	console.log(message,connectionStatus);

	return (<div>
		hello: {message?.message}
	</div>);
}

export default function App() {
	return (
		<Connector brokerUrl="ws://localhost:5173/tmmq">
			<MyComp />
		</Connector>
	)
}
