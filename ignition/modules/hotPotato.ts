import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("HotPotatoModuleV3", (m) => {
  const hotPotato = m.contract("HotPotato");

  return { hotPotato };
});