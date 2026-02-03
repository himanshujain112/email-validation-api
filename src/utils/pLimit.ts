export function pLimit(concurrency: number) {
	let active = 0;
	const queue: (() => void)[] = [];

	const next = () => {
		if (queue.length === 0 || active >= concurrency) return;
		active++;
		const fn = queue.shift()!;
		fn();
	};

	return function <T>(fn: () => Promise<T>): Promise<T> {
		return new Promise((resolve, reject) => {
			queue.push(async () => {
				try {
					const result = await fn();
					resolve(result);
				} catch (e) {
					reject(e);
				} finally {
					active--;
					next();
				}
			});
			next();
		});
	};
}
