export default class Semaphore {
    constructor() {
        this.queue = Promise.resolve();
    }

    async critical(fn) {
        const previous = this.queue;

        let release;
        this.queue = new Promise(resolve => {
            release = resolve;
        });

        await previous;

        try {
            return await fn();
        }
        finally {
            release();
        }
    }
}