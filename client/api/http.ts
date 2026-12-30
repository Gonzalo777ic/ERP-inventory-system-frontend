import axios from "axios";
import { inventoryApiBase } from "./apiBases";

export const http = axios.create({
  baseURL: inventoryApiBase(),
});
