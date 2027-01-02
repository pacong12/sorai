type Device = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
const LITTLE_MEMORY = 2;
/** Too little memory for pictures in 3D, or a guest who pays for every megabyte. */
export const isWeakDevice = () => {
  const { connection, deviceMemory = LITTLE_MEMORY + 1 } = navigator as Device;
  return Boolean(connection?.saveData) || deviceMemory <= LITTLE_MEMORY;
};
export const hasGraphics = () => document.createElement("canvas").getContext("webgl2") !== null;
