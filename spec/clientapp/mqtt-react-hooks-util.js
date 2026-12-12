import {Connector, useSubscription} from "mqtt-react-hooks";
import {useEffect} from "react";

export function useEventSubscription(topic, callback) {
    const { client } = useSubscription(topic);

    useEffect(() => {
        if (!client) return;

        const handler = (receivedTopic, message, packet) => {
            if (receivedTopic === topic) {
                callback(message, packet);
            }
        };

        client.on('message', handler);

        return () => client.off('message', handler);
    }, [client, topic, callback]);
}