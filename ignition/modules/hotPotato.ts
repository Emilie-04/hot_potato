import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("HotPotatoModule", (m) => {
  const hotPotato = m.contract("HotPotato");

  return { hotPotato };
});