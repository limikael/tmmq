export class ResolvablePromise extends Promise {
    constructor(executor) {
        let resolve, reject;

        super((res, rej) => {
            resolve = res;
            reject = rej;

            if (executor) {
                executor(res, rej);
            }
        });

        this.resolve = resolve;
        this.reject = reject;
    }
}

export function pathSplit(pathString) {
    return pathString.split("/").filter(s=>s.length);
}

export function awaitEvent(target, resolveOn, {rejectOn}={}) {
    return new Promise((resolve, reject)=>{
        function errHandler(ev) {
            reject(new Error(ev));
        }

        function handler(ev) {
            if (target.removeEventListener)
                target.removeEventListener(resolveOn,handler);

            if (target.off)
                target.off(resolveOn,handler);

            if (rejectOn) {
                if (target.removeEventListener)
                    target.removeEventListener(rejectOn,errHandler);

                if (target.off)
                    target.off(rejectOn,errHandler);
            }

            resolve(ev);
        }

        if (target.addEventListener)
            target.addEventListener(resolveOn,handler);

        if (target.on)
            target.on(resolveOn,handler);

        if (rejectOn) {
            if (target.addEventListener)
                target.addEventListener(rejectOn,errHandler);

            if (target.on)
                target.on(rejectOn,errHandler);
        }
    });
}
