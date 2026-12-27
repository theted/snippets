import { BlockList, isIPv6 } from 'node:net';

const privateNetworks = new BlockList();
privateNetworks.addSubnet('127.0.0.0', 8);
privateNetworks.addSubnet('10.0.0.0', 8);
privateNetworks.addSubnet('172.16.0.0', 12);
privateNetworks.addSubnet('192.168.0.0', 16);
privateNetworks.addSubnet('169.254.0.0', 16);
privateNetworks.addAddress('::1', 'ipv6');
privateNetworks.addSubnet('fc00::', 7, 'ipv6');
privateNetworks.addSubnet('fe80::', 10, 'ipv6');

/**
 * Fastify `trustProxy` for `hops` reverse proxies on a private network (host nginx
 * and the app container). A bare hop count is ignored by Fastify, because it cannot
 * tell a proxy from a client that connects directly.
 */
export const proxyTrust = (hops: number) => {
  if (hops <= 0) return false;

  return (address: string, hop: number) =>
    hop < hops && privateNetworks.check(address, isIPv6(address) ? 'ipv6' : 'ipv4');
};
