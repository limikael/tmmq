import TmmqServer from "./TmmqServer.js";

export function tmmqVitePlugin(options = {}) {
	if (!options.pathname)
		options.pathname="/tmmq";

	const tmmq=new TmmqServer(options);

	return {
		name: "tmmq",
		configureServer: async (server)=>{
			/*server.httpServer.on("upgrade", (req) => {
				console.log("Upgrade:", req.url);
			});*/

			return await tmmq.attachToHttpServer(server.httpServer);
		}
  	};
}