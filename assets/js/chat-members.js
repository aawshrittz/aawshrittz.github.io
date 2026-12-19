/* Friends who can sign in to the Chat tab on the Osaragi page.
   Only a SHA-256 hash of each password is stored here, never the password itself.
   To add a friend: hash the password (printf %s 'password' | sha256sum) and add a line. */
window.CHAT_MEMBERS = [
  { name: "Arman",  hash: "a82cc8b296c9466b8cd3aa067320e36e9a44507c39cb41456841cc796e274dba" },
  { name: "Suyash", hash: "0c9e48e04732440453801a84f5d1f61743579dfb25fcf5d2032960e79ac76fd6" },
  { name: "Jitesh", hash: "a75fef0b91c87df78a97648dbba643a84c19861fb6e16dcb912e16959dab3f9a" },
  { name: "Aishal", hash: "6f1295c87f565780b3594b198a79e6dac01d20cc19c0bb5b3646040955054169" },
  { name: "Piyush", hash: "789fae855ae6e46b748721ecf93a250ccb51b3b260638b24511311011fb33989" },
  { name: "Krish",  hash: "b06a6b143138934d044ad2cea35b862422703e1dbb83a7a85d1b1701071f2943" },
  { name: "Aawshrit", hash: "7af36150c069a61ea3c9e95b7094912f75e025509eea02d555a5b8ee62446d33" },
];
