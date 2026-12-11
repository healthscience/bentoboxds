const { defineConfig } = require("cypress");

module.exports = defineConfig({
  e2e: {
    specPattern: "cypress/e2e/**/*.{cy,spec}.{js,jsx,ts,tsx}",
    baseUrl: "https://localhost:5173/",
    pageLoadTimeout: 120000,
    setupNodeEvents(on, config) {
      const { spawn } = require('child_process');
      const path = require('path')
      const fs = require('fs');
      const os = require('os');
      const net = require('net');
      let hop = null
      let hopEmpty = null
      const EMPTY_STORE = 'lifestrap-e2e';
      const emptyStorePath = () => path.join(os.homedir(), `.${EMPTY_STORE}`);

      const isHOPPortAvailable = () => new Promise((resolve, reject) => {
        const server = net.createServer();
        server.once('error', (error) => {
          if (error.code === 'EADDRINUSE') resolve(false);
          else reject(error);
        });
        server.once('listening', () => server.close((error) => {
          if (error) reject(error);
          else resolve(true);
        }));
        server.listen(9888, '127.0.0.1');
      });

      const waitForProcessExit = (process, timeoutMs) => new Promise((resolve) => {
        if (process.exitCode !== null || process.signalCode !== null) return resolve(true);
        const onExit = () => {
          clearTimeout(timer);
          resolve(true);
        };
        const timer = setTimeout(() => {
          process.removeListener('exit', onExit);
          resolve(false);
        }, timeoutMs);
        process.once('exit', onExit);
      });

      const waitForHOPReady = (process, timeoutMs = 30000) => new Promise((resolve, reject) => {
        let retryTimer;
        const timeout = setTimeout(() => finish(new Error('Timed out waiting for HOP on port 9888')), timeoutMs);
        const onExit = (code, signal) => finish(new Error(`HOP exited before becoming ready (code ${code}, signal ${signal})`));
        const finish = (error) => {
          clearTimeout(timeout);
          clearTimeout(retryTimer);
          process.removeListener('exit', onExit);
          if (error) reject(error);
          else resolve();
        };
        const probe = () => {
          if (process.exitCode !== null || process.signalCode !== null) {
            finish(new Error('HOP exited before becoming ready'));
            return;
          }
          const socket = net.createConnection({ host: '127.0.0.1', port: 9888 });
          socket.once('connect', () => {
            socket.destroy();
            finish();
          });
          socket.once('error', () => {
            socket.destroy();
            retryTimer = setTimeout(probe, 200);
          });
        };
        process.once('exit', onExit);
        probe();
      });

      const waitForHOPPortRelease = async (timeoutMs = 5000) => {
        const deadline = Date.now() + timeoutMs;
        while (Date.now() < deadline) {
          if (await isHOPPortAvailable()) return true;
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
        return false;
      };

      const stopEmptyHOP = async () => {
        if (!hopEmpty) return true;
        const process = hopEmpty;
        hopEmpty = null;
        if (process.exitCode === null && process.signalCode === null) {
          process.kill('SIGTERM');
          if (!await waitForProcessExit(process, 5000)) {
            process.kill('SIGKILL');
            await waitForProcessExit(process, 2000);
          }
        }
        if (!await waitForHOPPortRelease()) {
          throw new Error('HOP did not release port 9888 after shutdown');
        }
        return true;
      };

      on('task', {
        async 'startServer'() {
          const baseHOPStepsUp = path.join(__dirname, '..') + '/hop';
          const fs = require('fs');
          const net = require('net');
          
          // Check if HOP directory exists
          if (!fs.existsSync(baseHOPStepsUp)) {
            console.log('HOP directory not found at:', baseHOPStepsUp);
            return 'HOP directory not found';
          }
          
          // Check if port 9888 is already in use
          const checkPort = () => {
            return new Promise((resolve) => {
              const server = net.createServer();
              server.once('error', (err) => {
                if (err.code === 'EADDRINUSE') {
                  console.log('Port 9888 is already in use, assuming HOP is running');
                  resolve(true);
                } else {
                  resolve(false);
                }
              });
              server.once('listening', () => {
                server.close();
                resolve(false);
              });
              server.listen(9888);
            });
          };
          
          const portInUse = await checkPort();
          if (portInUse) {
            return 'happy';
          }
          
          // Start the HOP server
          try {
            hop = spawn('/usr/bin/npm', ['run', 'start', '--test-storage-name', 'test-hop-storage'], { stdio: 'inherit', cwd: baseHOPStepsUp });
            return 'happy'
          } catch (error) {
            console.error('Failed to start HOP server:', error);
            return 'Failed to start HOP server';
          }
        },
        async 'stopServer'() {
          // Stop the HOP server
          if (hop) {
            hop.kill()
          }
          return true
        },
        async 'resetEmptyStorage'() {
          if (!await isHOPPortAvailable()) {
            throw new Error('Cannot reset lifestrap-e2e while port 9888 is occupied');
          }
          fs.rmSync(emptyStorePath(), { recursive: true, force: true });
          console.log(`Wiped empty HOP storage at ${emptyStorePath()}`);
          return true
        },
        async 'startEmptyServer'() {
          const baseHOPStepsUp = path.join(__dirname, '..', 'hop');

          if (!fs.existsSync(baseHOPStepsUp)) {
            throw new Error(`HOP directory not found at: ${baseHOPStepsUp}`);
          }
          if (hopEmpty) {
            throw new Error('The lifestrap HOP process is already tracked as running');
          }
          if (!await isHOPPortAvailable()) {
            throw new Error('Port 9888 is already in use; refusing to start lifestrap HOP');
          }

          hopEmpty = spawn(process.execPath, ['src/index.js', EMPTY_STORE], { stdio: 'inherit', cwd: baseHOPStepsUp });
          try {
            await waitForHOPReady(hopEmpty);
            return 'happy'
          } catch (error) {
            await stopEmptyHOP();
            throw error;
          }
        },
        async 'stopEmptyServer'() {
          return stopEmptyHOP()
        }
      })

      on('after:run', async () => {
        await stopEmptyHOP()
      })
    }
  },
  component: {
    devServer: {
      framework: "vue",
      bundler: "vite",
    },
  },
});
