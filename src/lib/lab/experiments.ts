import { pods, timed, type Group } from './lesson'

export const experiments = [
  {
    title: 'Network',
    categories: [
      {
        name: 'Network',
        kind: 'NetworkChaos',
        doc: 'simulate-network-chaos-on-kubernetes',
        lessons: [
          {
            id: 'network-delay',
            title: 'Network delay',
            description: 'See how a slower connection affects an order at checkout.',
            tryIt: 'Switch Direction to Both. A request and its reply each cross the slow link once.',
            fields: ['link', 'latency', ...timed, 'direction'],
          },
          {
            id: 'network-loss',
            title: 'Packet loss',
            description: 'Drop packets on one link and follow the requests that still get through.',
            tryIt:
              'Compare To with Both at 50% loss. In this model, both packets must arrive for one request to succeed.',
            fields: ['link', 'loss', ...timed, 'direction'],
          },
          {
            id: 'network-partition',
            title: 'Network partition',
            description: 'Cut a connection while keeping both services running.',
            tryIt: 'Switch from To to From. The request reaches its destination, but the reply cannot get back.',
            fields: ['link', ...timed, 'direction'],
          },
          {
            id: 'network-duplicate',
            title: 'Packet duplication',
            description: 'Make extra copies of packets and see how TCP handles them.',
            tryIt:
              'Set duplication to 100% in both directions. The link carries twice as many packets, but the store processes each order once.',
            fields: ['link', 'duplicate', 'duration', 'direction'],
          },
          {
            id: 'network-corrupt',
            title: 'Packet corruption',
            description: 'Damage packets on one link and watch the receiver reject them.',
            tryIt:
              'Compare corruption with packet loss. This shop discards damaged packets after checking them and never retries.',
            fields: ['link', 'corrupt', ...timed, 'direction'],
          },
          {
            id: 'network-bandwidth',
            title: 'Bandwidth limit',
            description: 'Limit the rate at which an 80 kB request crosses a link.',
            tryIt: 'Double the bandwidth to halve the transfer time. The shop still spends 40 ms processing the order.',
            fields: ['link', 'bandwidth', ...timed],
          },
          {
            id: 'network-netem',
            title: 'Delay and loss',
            description: 'Combine two network faults in one netem rule.',
            tryIt: 'Increase the delay past the timeout. Even packets that survive loss can now arrive too late.',
            fields: ['link', 'latency', 'loss', ...timed],
          },
        ],
      },
    ],
  },
  {
    title: 'DNS',
    categories: [
      {
        name: 'DNS',
        kind: 'DNSChaos',
        doc: 'simulate-dns-chaos-on-kubernetes',
        lessons: [
          {
            id: 'dns-error',
            title: 'DNS failure',
            description: 'Make a service name fail to resolve before a connection opens.',
            tryIt:
              'Change the target service. Only callers looking up that name see errors. The demo bypasses the DNS cache.',
            fields: ['service', 'duration'],
          },
          {
            id: 'dns-random',
            title: 'Random DNS answer',
            description: 'Return an unexpected address for a service lookup.',
            tryIt:
              'Compare the result with DNS failure. This lookup succeeds, but the simulated address leads to an unreachable host.',
            fields: ['service', ...timed],
          },
        ],
      },
    ],
  },
  {
    title: 'Workloads',
    categories: [
      {
        name: 'Pod',
        kind: 'PodChaos',
        doc: 'simulate-pod-chaos-on-kubernetes',
        lessons: [
          {
            id: 'pod-kill',
            title: 'Pod kill',
            description: 'Delete selected pods and watch the Deployment replace them.',
            tryIt:
              'Go back to Select targets and switch services. Compare how many pods can still serve orders while a new pod starts.',
            fields: pods,
          },
          {
            id: 'container-kill',
            title: 'Container kill',
            description: 'Stop the application container and watch it restart in the same pod.',
            tryIt:
              'Compare this with Pod kill. With restartPolicy set to Always, the kubelet restarts the container and preserves the pod identity.',
            fields: pods,
          },
          {
            id: 'pod-failure',
            title: 'Pod failure',
            description: 'Keep selected pods unavailable until the experiment ends.',
            tryIt:
              'Select all pods. The service loses every endpoint until the fault is removed and readiness recovers.',
            fields: [...pods, 'duration'],
          },
        ],
      },
      {
        name: 'Stress',
        kind: 'StressChaos',
        doc: 'simulate-heavy-stress-on-kubernetes',
        lessons: [
          {
            id: 'stress-cpu',
            title: 'CPU stress',
            description: 'Compete for CPU time and watch the request queue grow.',
            tryIt: 'Raise the load past 80%. The model shares a single core between the app and one worker.',
            fields: ['service', 'cpu', ...timed],
          },
          {
            id: 'stress-memory',
            title: 'Memory stress',
            description: 'Allocate memory in a container with a 256 MiB limit.',
            tryIt:
              'The app already uses 64 MiB. Increase the allocation past the remaining headroom to see what happens when the worker runs out of memory.',
            fields: ['service', 'size', 'duration'],
          },
        ],
      },
      {
        name: 'Time',
        kind: 'TimeChaos',
        doc: 'simulate-time-chaos-on-kubernetes',
        lessons: [
          {
            id: 'time-skew',
            title: 'Clock skew',
            description: 'Move a service clock forward and check whether fresh tokens still work.',
            tryIt:
              'Tokens have 60 seconds left at issuance. A clock that is 60 seconds fast sees each new token as expired.',
            fields: ['service', 'skew', 'duration'],
          },
        ],
      },
    ],
  },
  {
    title: 'Application',
    categories: [
      {
        name: 'HTTP',
        kind: 'HTTPChaos',
        doc: 'simulate-http-chaos-on-kubernetes',
        lessons: [
          {
            id: 'http-delay',
            title: 'HTTP delay',
            description: 'Slow down matching responses without delaying other routes.',
            tryIt: 'Change the match path to /health. The store sends GET /orders, so requests no longer match.',
            fields: ['path', 'latency', ...timed],
          },
          {
            id: 'http-abort',
            title: 'HTTP abort',
            description: 'Close matching responses before they reach the caller.',
            tryIt:
              'Select /health to leave GET /orders alone. An abort cuts the connection before a status code is returned.',
            fields: ['path', 'duration'],
          },
        ],
      },
      {
        name: 'JVM',
        kind: 'JVMChaos',
        doc: 'simulate-jvm-application-chaos',
        lessons: [
          {
            id: 'jvm-latency',
            title: 'Slow Java method',
            description: 'Delay the stock lookup method inside the Inventory JVM.',
            tryIt:
              'Raise the method delay above the caller’s remaining budget. The network stays healthy while the Java call stalls.',
            fields: ['latency', ...timed],
          },
        ],
      },
    ],
  },
  {
    title: 'Storage and kernel',
    categories: [
      {
        name: 'I/O',
        kind: 'IOChaos',
        doc: 'simulate-io-chaos-on-kubernetes',
        lessons: [
          {
            id: 'io-latency',
            title: 'Slow file reads',
            description: 'Delay reads of the stock file on the Inventory volume.',
            tryIt:
              'Lower Affected reads to 50%. The average changes even though every delayed read still pays the full penalty.',
            fields: ['percent', 'latency', ...timed],
          },
          {
            id: 'io-fault',
            title: 'File read failure',
            description: 'Return an I/O error when Inventory reads its stock file.',
            tryIt: 'Reduce the fraction of reads returning EIO. Each order depends on exactly one read in this model.',
            fields: ['percent', 'duration'],
          },
        ],
      },
      {
        name: 'Block device',
        kind: 'BlockChaos',
        doc: 'simulate-block-chaos-on-kubernetes',
        lessons: [
          {
            id: 'block-delay',
            title: 'Block device delay',
            description: 'Add latency to each disk operation on a local Inventory volume.',
            tryIt: 'Compare with a file delay. One stock lookup needs two sequential block reads in this example.',
            fields: ['latency', ...timed],
          },
        ],
      },
      {
        name: 'Kernel',
        kind: 'KernelChaos',
        doc: 'simulate-kernel-chaos-on-kubernetes',
        lessons: [
          {
            id: 'kernel-failure',
            title: 'Kernel allocation failure',
            description: 'Model allocation failures in a selected Linux call chain.',
            tryIt:
              'Vary the failure probability. The model assumes one eligible allocation per operation and no retries.',
            fields: ['probability', 'duration'],
          },
        ],
      },
    ],
  },
  {
    title: 'Infrastructure',
    categories: [
      {
        name: 'Physical machine',
        kind: 'PhysicalMachineChaos',
        doc: 'simulate-physical-machine-chaos',
        lessons: [
          {
            id: 'host-delay',
            title: 'Host network delay',
            description: 'Slow outbound traffic from a physical Checkout host to Inventory.',
            tryIt:
              'The host rule matches an interface and destination address. Adjust the delay and compare it with the client timeout.',
            fields: ['latency', ...timed],
          },
        ],
      },
      ...(
        [
          ['aws-stop', 'AWS', 'AWSChaos', 'EC2 instance'],
          ['azure-stop', 'Azure', 'AzureChaos', 'virtual machine'],
          ['gcp-stop', 'GCP', 'GCPChaos', 'Compute Engine instance'],
        ] as const
      ).map(([id, name, kind, instance]) => ({
        name,
        kind,
        doc: 'simulate-' + name.toLowerCase() + '-chaos',
        lessons: [
          {
            id,
            title: name + ' instance stop',
            description: 'Stop the ' + instance + ' hosting Inventory and watch the store lose its backend.',
            tryIt:
              'Step past the deadline. The provider starts the instance again, then the application needs time to become ready.',
            fields: ['duration'] as const,
          },
        ],
      })),
      {
        name: 'Remote cluster',
        kind: 'NetworkChaos',
        doc: 'remote-cluster-management',
        lessons: [
          {
            id: 'remote-cluster',
            title: 'Remote cluster',
            description: 'Send an experiment from the control cluster to a remote shop.',
            tryIt:
              'Switch clusters and inspect remoteCluster in the YAML. Only the selected shop receives the experiment.',
            fields: ['cluster', 'latency', ...timed],
          },
        ],
      },
    ],
  },
] as const satisfies readonly Group[]
