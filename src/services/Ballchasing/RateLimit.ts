let currentWait: Promise<void> = Promise.resolve();
export function RateLimit(rate: number): CallableFunction {
    return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
        const method = descriptor.value;
        descriptor.value = async function (...args: any[]) {
            await currentWait;
            currentWait = currentWait.then(() => new Promise(resolve => setTimeout(resolve, rate)));
            const result = await method.apply(this, args);
            return result;
        };
        return descriptor;
    };
}
