import { mount } from "svelte";
import App from "./App.svelte";
import "../src/styles.css";

const target = document.getElementById("app");
if (!target) throw new Error("goemoji demo: #app not found");

mount(App, { target });
