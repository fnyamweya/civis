const consoleGuardrails = {
	info: (payload: Record<string, unknown>, message: string) => {
		console.info(message, payload);
	},
};

consoleGuardrails.info({ worker: "ai-jobs" }, "Worker booted");
