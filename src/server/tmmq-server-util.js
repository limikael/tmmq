import {pathSplit} from "../utils/js-util.js";

export function parseTopic(topicString) {
	let parts=pathSplit(topicString);
	let [host,port]=parts[0].split(":");
	if (!port)
		port=502;

	if (parts.length<2)
		return;

	let topic={
		host,
		port,
		deviceId: parts[1]
	};

	topic.deviceTopic=`${topic.host}:${topic.port}/${topic.deviceId}`;

	if (parts.length==2) {
		return ({
			type: "device",
			...topic,
		});
	}

	if (parts.length==3) {
		if (parts[2]=="log") {
			return ({
				type: "log",
				...topic,
			});
		}

		if (parts[2]=="status") {
			return ({
				type: "status",
				...topic,
			});
		}

		return ({
			type: "register",
			...topic,
			register: parts[2],
			registerTopic: `${topic.deviceTopic}/${parts[2]}`
		});
	}

	return topic;
}