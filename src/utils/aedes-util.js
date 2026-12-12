import {WebSocketServer, createWebSocketStream} from "ws";

export function aedesAttachToHttpServer(aedes, httpServer, options={}) {
	let pathname=options.pathname;
	if (!pathname)
		pathname="/";

	const wss=new WebSocketServer({noServer: true});

	const onUpgrade = (req, socket, head) => {
		//console.log("on upgrade...");
		const reqPathname = new URL(req.url, "http://localhost").pathname;
		//console.log("upgrade, pathname="+pathname);

		if (reqPathname!==pathname)
			return;

		wss.handleUpgrade(req, socket, head, ws => {
			aedes.handle(createWebSocketStream(ws), req);
		});
	};

	httpServer.on("upgrade", onUpgrade);
	return wss;
}

export function aedesPublishAsync(aedes, packet) {
    return new Promise((resolve, reject) => {
        aedes.publish(packet, err => {
            if (err) reject(err);
            else resolve();
        });
    });
}