import type { Block } from '../types';

// Online version of P5-2-LAB2_Zero_Trust_Network_Access_Open_Ziti_20261125.01 (wording kept from the handout).
export const lab2Content: Block[] = [
  { type: 'h2', id: 'concepts', text: { en: 'Part 0 · Key concepts' } },
  { type: 'p', text: { en: 'OpenZiti is an open-source Zero Trust networking platform. It connects applications and services without exposing them to the public internet: a private, encrypted overlay network on top of your existing network.' } },
  { type: 'table', head: [{ en: 'Component' }, { en: 'What it does' }, { en: 'Analogy' }], rows: [
    ['Controller', 'Manages configuration, authentication and policies.', 'The security guard who checks IDs.'],
    ['Edge Router', 'Forwards encrypted traffic between clients and services.', 'A tunnel through a mountain.'],
    ['Identity', 'Proves who is trying to access something.', 'Your driver’s licence.'],
    ['Service', 'The application or resource you protect.', 'A VIP room in a club.'],
    ['Terminator', 'Links the virtual service to the real backend.', 'The last mile of a delivery route.'],
    ['Policies', 'Decide which identity may dial which service through which router.', 'The guest list.'],
  ] },
  { type: 'callout', tone: 'warning', title: { en: 'The golden rule of Zero Trust' }, text: { en: 'If there is no policy, there is NO access. Nothing is allowed by default.' } },

  { type: 'h2', id: 'setup', text: { en: 'Part 1 · Prerequisites' } },
  { type: 'list', items: [
    { en: 'A Linux VM with Docker and Docker Compose (the Docker host).' },
    { en: 'A Windows 10/11 machine (physical or VM) with internet access.' },
    { en: 'Both machines on the same network for the lab.' },
  ] },
  { type: 'code', lang: 'bash', title: 'Install Docker on Ubuntu', code: `$ sudo apt update && sudo apt upgrade -y
$ sudo apt install -y ca-certificates curl
# Add Docker's official GPG key
$ sudo install -m 0755 -d /etc/apt/keyrings
$ sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
$ sudo chmod a+r /etc/apt/keyrings/docker.asc
# Add the repository
$ echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
# Install Docker
$ sudo apt update
$ sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin` },

  { type: 'h2', id: 'deploy', text: { en: 'Part 2 · Deploy the OpenZiti network' } },
  { type: 'step', n: '2.1', title: { en: 'Create the working directory and get the compose file' }, blocks: [
    { type: 'code', lang: 'bash', code: `$ mkdir ~/ziti-lab
$ cd ~/ziti-lab
$ wget https://get.openziti.io/dock/all-in-one/compose.yml` },
  ] },
  { type: 'step', n: '2.3', title: { en: 'Configure the environment' }, blocks: [
    { type: 'code', lang: 'bash', title: '~/ziti-lab/.env', code: `$ cat > .env << EOF
ZITI_CTRL_ADVERTISED_ADDRESS=quickstart
ZITI_PWD=admin
ZITI_HOME=./config
EOF` },
    { type: 'list', items: [
      { en: '`ZITI_CTRL_ADVERTISED_ADDRESS`: the hostname clients use to reach the controller.' },
      { en: '`ZITI_PWD`: admin password for the Ziti console (lab only).' },
      { en: '`ZITI_HOME`: where configuration files are stored.' },
    ] },
  ] },
  { type: 'step', n: '2.4', title: { en: 'Start OpenZiti and verify' }, blocks: [
    { type: 'code', lang: 'bash', code: `$ docker compose up -d
# wait about 30 seconds
$ docker compose ps` },
    { type: 'p', text: { en: 'Expected: all containers show the “Up” status.' } },
  ] },
  { type: 'step', n: '2.6', title: { en: 'Find your Docker gateway IP (critical)' }, blocks: [
    { type: 'code', lang: 'bash', code: '$ ip addr show docker0 | grep inet' },
    { type: 'output', code: 'inet 172.17.0.1/16' },
    { type: 'callout', tone: 'warning', text: { en: 'Containers use this IP to reach services on the Docker host. On Linux, host.docker.internal does NOT work: use this IP.' } },
  ] },

  { type: 'h2', id: 'web', text: { en: 'Part 3 · Start the web server to protect' } },
  { type: 'code', lang: 'bash', code: `$ docker run -d --name test-web -p 8080:80 nginx:alpine
$ docker ps | grep test-web
$ curl http://localhost:8080` },
  { type: 'p', text: { en: 'You should see HTML output from Nginx. The server is reachable only from the Docker host itself, exactly how a Zero Trust service should be.' } },

  { type: 'h2', id: 'configure', text: { en: 'Part 4 · Configure OpenZiti (CLI)' } },
  { type: 'step', n: '4.1', title: { en: 'Enter the container and log in' }, blocks: [
    { type: 'code', lang: 'bash', code: `$ docker exec -it $(docker compose ps -q quickstart) bash
$ ziti edge login localhost:1280 -u admin -p admin` },
    { type: 'output', code: 'You are logged in as admin' },
  ] },
  { type: 'step', n: '4.3', title: { en: 'Create the host and intercept configurations' }, blocks: [
    { type: 'code', lang: 'bash', code: `# Where the REAL service lives (use your Docker gateway IP)
$ ziti edge create config web-host-config host.v1 '{"protocol":"tcp", "address":"172.17.0.1","port":8080}'
# How clients reach it: web.ziti on port 80
$ ziti edge create config web-intercept-config intercept.v1 '{"protocols":["tcp"],"addresses":["web.ziti"], "portRanges":[{"low":80,"high":80}]}'` },
  ] },
  { type: 'step', n: '4.5', title: { en: 'Create the service and the user identity' }, blocks: [
    { type: 'code', lang: 'bash', code: `$ ziti edge create service web-service --configs web-host-config,web-intercept-config
$ ziti edge create identity user john-doe -o john-doe.jwt` },
    { type: 'p', text: { en: 'The .jwt file is an enrollment token. Loaded into Ziti Desktop Edge, it proves “I am John Doe” to the controller.' } },
  ] },
  { type: 'step', n: '4.8', title: { en: 'Create the terminator' }, blocks: [
    { type: 'code', lang: 'bash', code: `$ ziti edge list services
$ ziti edge list edge-routers
$ ziti edge create terminator <SERVICE_ID> <ROUTER_ID> tcp:172.17.0.1:8080` },
    { type: 'callout', tone: 'tip', text: { en: 'Replace the highlighted placeholders with the IDs listed by the two commands above. Without a terminator, clients have nothing to connect to.' } },
  ] },
  { type: 'step', n: '4.9', title: { en: 'Create the access policies (the Zero Trust rules)' }, blocks: [
    { type: 'code', lang: 'bash', code: `# Allows john-doe to dial the service
$ ziti edge create service-policy web-dial-policy Dial --service-roles '@web-service' --identity-roles '@john-doe'
# Allows john-doe to use the edge routers
$ ziti edge create edge-router-policy web-router-policy --edge-router-roles '#all' --identity-roles '@john-doe'` },
    { type: 'callout', tone: 'checkpoint', text: { en: 'If either policy did not exist, John would have NO access. Run the four `ziti edge list` commands (services, identities, service-policies, terminators) and check that each object exists before you go on.' } },
  ] },

  { type: 'h2', id: 'client', text: { en: 'Part 5 · Configure the Windows client' } },
  { type: 'step', n: '5.1', title: { en: 'Install Ziti Desktop Edge and fix name resolution' }, blocks: [
    { type: 'list', ordered: true, items: [
      { en: 'Download Ziti Desktop Edge for Windows (release 2.9.7.1) and install it with default settings.' },
      { en: 'Open Notepad as Administrator and edit `C:\\Windows\\System32\\drivers\\etc\\hosts`.' },
      { en: 'Add the line below with your Docker host’s LAN IP (not 127.0.0.1, not 172.17.x.x).' },
    ] },
    { type: 'code', lang: 'text', title: 'C:\\Windows\\System32\\drivers\\etc\\hosts', code: '<YOUR_DOCKER_HOST_IP> quickstart' },
  ] },
  { type: 'step', n: '5.3', title: { en: 'Enroll the identity and test' }, blocks: [
    { type: 'list', ordered: true, items: [
      { en: 'In Ziti Desktop Edge, click ADD IDENTITY, then “From File”, and pick john-doe.jwt.' },
      { en: 'The identity shows “Online”. Expand it and turn on web-service.' },
      { en: 'Open http://web.ziti in your browser: you should see the Nginx welcome page.' },
    ] },
  ] },

  { type: 'h2', id: 'exercises', text: { en: 'Part 8 · Exercises and evidence' } },
  { type: 'step', n: 'Ex 1', title: { en: 'Prove the service is hidden' }, blocks: [
    { type: 'p', text: { en: 'From Windows, try to reach http://<DOCKER_HOST_IP>:80 directly. It should fail (connection refused or timeout).' } },
    { type: 'question', q: { id: 'lab2-q1', kind: 'long', prompt: { en: 'Why can’t you access the service directly even though the server is running?' } } },
  ] },
  { type: 'step', n: 'Ex 2', title: { en: 'Demonstrate access control' }, blocks: [
    { type: 'code', lang: 'bash', title: 'Remove access, test http://web.ziti, then restore it', code: `$ ziti edge delete service-policy web-dial-policy
# test http://web.ziti again: it should fail
$ ziti edge create service-policy web-dial-policy Dial --service-roles '@web-service' --identity-roles '@john-doe'` },
    { type: 'question', q: { id: 'lab2-q2', kind: 'long', prompt: { en: 'What does this demonstrate about Zero Trust?' } } },
  ] },
  { type: 'step', n: 'Ex 3', title: { en: 'Create a second identity without access' }, blocks: [
    { type: 'code', lang: 'bash', code: '$ ziti edge create identity user malory -o malory.jwt' },
    { type: 'question', q: { id: 'lab2-q3', kind: 'long', prompt: { en: 'Add malory.jwt as a second identity. Does Malory see web-service? Why or why not?' } } },
  ] },
  { type: 'question', q: { id: 'lab2-ev', kind: 'evidence', prompt: { en: 'Deliverable: screenshot of nmap showing the closed port, and of successful access through Ziti.' } } },
];
