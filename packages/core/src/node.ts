import { setNodeHttpInstaller } from './engine/adapters';
import { installNodeHttp } from './interceptors/node-http/node';

setNodeHttpInstaller(installNodeHttp);
export * from './index';
