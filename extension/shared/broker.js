// The sign-in server for people without their own Google client. It needs no host permission, so moving it prompts nobody. The client id is public; the secret stays on the server.
export const BROKER = {
  clientId: "566089642395-ba59gf3v6a7ggldre1crj948k16m4mce.apps.googleusercontent.com",
  tokenUrl: "https://powertasks.app/token",
  // Chrome and Edge come back through our domain; Firefox keeps its loopback address.
  callbackUrl: "https://powertasks.app/oauth/callback",
};
