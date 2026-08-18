import { hasTierRedundancy, isNodeSpof, filterSpofNodeIds, filterSpofDetails } from './spof';
import { Node } from '@xyflow/react';

// Test 1: App Server Cluster with 3 instances and autoscaling=true
const appServerRedundant: Node = {
  id: 'app1',
  type: 'customNode',
  position: { x: 0, y: 0 },
  data: { label: 'App Server Cluster', type: 'app_server', config: { instances: 3, autoscaling: true } },
};

// Test 2: App Server with 1 instance and autoscaling=false
const appServerSingle: Node = {
  id: 'app2',
  type: 'customNode',
  position: { x: 0, y: 0 },
  data: { label: 'Single App Server', type: 'app_server', config: { instances: 1, autoscaling: false } },
};

// Test 3: PostgreSQL with 2 read replicas
const postgresRedundant: Node = {
  id: 'db1',
  type: 'customNode',
  position: { x: 0, y: 0 },
  data: { label: 'PostgreSQL Primary', type: 'sql_db', config: { replicas: 2 } },
};

// Test 4: Single Load Balancer
const loadBalancerSingle: Node = {
  id: 'lb1',
  type: 'customNode',
  position: { x: 0, y: 0 },
  data: { label: 'API Load Balancer', type: 'load_balancer', config: { instances: 1 } },
};

const allNodes = [appServerRedundant, appServerSingle, postgresRedundant, loadBalancerSingle];
const rawSpofIds = ['app1', 'app2', 'db1', 'lb1'];

// Regression Verification Assertions
console.assert(hasTierRedundancy(appServerRedundant) === true, 'App Server with instances=3 + autoscaling=true MUST have tier redundancy');
console.assert(hasTierRedundancy(appServerSingle) === false, 'App Server with instances=1 + autoscaling=false MUST NOT have tier redundancy');
console.assert(hasTierRedundancy(postgresRedundant) === true, 'PostgreSQL with replicas=2 MUST have tier redundancy');
console.assert(hasTierRedundancy(loadBalancerSingle) === false, 'Single Load Balancer MUST NOT have tier redundancy');

const activeSpofs = filterSpofNodeIds(rawSpofIds, allNodes);
console.assert(!activeSpofs.includes('app1'), 'app1 MUST NOT be in active SPOFs');
console.assert(!activeSpofs.includes('db1'), 'db1 MUST NOT be in active SPOFs');
console.assert(activeSpofs.includes('app2'), 'app2 MUST be in active SPOFs');
console.assert(activeSpofs.includes('lb1'), 'lb1 MUST be in active SPOFs');
