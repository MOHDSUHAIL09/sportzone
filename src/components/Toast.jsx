import React from "react";
import { Toaster, toast } from "react-hot-toast";
export default function Toast() {
  return <Toaster position="top-center" reverseOrder={false} gutter={8}
    containerStyle={{ top: 20, zIndex: 999999 }}
    toastOptions={{ duration: 4000, success: { duration: 3000 }, error: { duration: 4000 } }} />;
}
export { toast };