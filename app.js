/** @typedef {import('pear-interface')} */ /* global Pear */

import DHT from "hyperdht";
import b4a from "b4a";
import cenc from "compact-encoding";

const dht = new DHT();

// This keypair is the peer identifier in the DHT
const keyPair = DHT.keyPair();
let connection = null;

const server = dht.createServer((conn) => {
  console.log("got connection!");

  if (connection) {
    conn.write(b4a.from("already connected", "utf-8"));
    conn.end();
  }

  connection = conn;
});

server.listen(keyPair).then(() => {
  console.log("listening on:", b4a.toString(keyPair.publicKey, "hex"));
  document.querySelector("footer").innerHTML =
    "Listening on: " + b4a.toString(keyPair.publicKey, "hex");
});

// Unnannounce the public key before exiting the process
// (This is not a requirement, but it helps avoid DHT pollution)
Pear.teardown(() => server.close());
Pear.updates(() => Pear.reload());

const trackPad = document.querySelector(".track-pad");
trackPad.addEventListener("click", (e) => {
  console.log("clicked track pad");

  trackPad.onpointermove = mouseMove;
  trackPad.onpointerup = mouseUp;
  trackPad.onpointerdown = mouseDown;
  trackPad.setPointerCapture(e.pointerId);
});

document.addEventListener("keydown", function (event) {
  keydown(event);
});

let currentKey = null;

function keydown(event) {
  if (!connection) return;
  currentKey = event.keyCode;
  connection.write(encodeInput());
}

function mouseMove(e) {
  if (!connection) return;
  connection.write(encodeInput(e.clientX, e.clientY));
}

function mouseDown(e) {
  if (!connection) return;
  connection.write(encodeInput(e.clientX, e.clientY, 1));
}

function mouseUp(e) {
  if (!connection) return;
  connection.write(encodeInput(e.clientX, e.clientY, 2));
}

function encodeInput(x, y, mouseState = 0) {
  const state = cenc.state();
  cenc.uint.preencode(state);
  cenc.uint.preencode(state);
  cenc.float32.preencode(state, x || -1);
  cenc.float32.preencode(state, y || -1);

  state.buffer = Buffer.allocUnsafe(state.end);

  cenc.uint.encode(state, mouseState);
  cenc.uint.encode(state, currentKey || 0);
  cenc.float32.encode(state, x || -1);
  cenc.float32.encode(state, y || -1);
  cenc;

  return state.buffer;
}
