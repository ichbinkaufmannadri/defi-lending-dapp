const readline = require("readline");

/**
 * Prompts for a private key without ever writing it to disk or shell
 * history. In an interactive terminal, characters are masked with "*" as
 * they're typed. If stdin isn't a TTY (piped input, CI), it just reads the
 * line plainly — there's no screen to shoulder-surf in that case anyway.
 */
function promptPrivateKey(question = "Enter your testnet wallet's private key (input hidden): ") {
  return new Promise((resolve) => {
    if (!process.stdin.isTTY) {
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      rl.question(question, (answer) => {
        rl.close();
        resolve(answer.trim());
      });
      return;
    }

    process.stdout.write(question);
    let value = "";

    const onData = (chunk) => {
      const char = chunk.toString("utf8");
      if (char === "\n" || char === "\r" || char === "\u0004") {
        process.stdin.removeListener("data", onData);
        process.stdin.setRawMode(false);
        process.stdin.pause();
        process.stdout.write("\n");
        resolve(value.trim());
      } else if (char === "\u0003") {
        process.stdout.write("\n");
        process.exit(1); // Ctrl+C
      } else if (char === "\u007f" || char === "\b") {
        if (value.length > 0) {
          value = value.slice(0, -1);
          process.stdout.write("\b \b"); // erase the last "*" visually
        }
      } else {
        value += char;
        process.stdout.write("*");
      }
    };

    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", onData);
  });
}

module.exports = { promptPrivateKey };
