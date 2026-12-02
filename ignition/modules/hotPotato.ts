import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("HotPotatoModuleV2", (m) => {
  const hotPotato = m.contract("HotPotato");

  return { hotPotato };
});