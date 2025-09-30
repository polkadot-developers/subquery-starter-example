import {
  SubstrateExtrinsic,
  SubstrateEvent,
  SubstrateBlock,
} from "@subql/types";
import { Account, Transfer } from "../types";

// Type aliases for clarity
type AccountId = string;
type Balance = bigint;
type BlockNumber = number;

// Simple utility functions
function extractAccountId(account: any): AccountId {
  return account?.toString() || String(account);
}

function convertToBalance(amount: any): Balance {
  return typeof amount === 'bigint' ? amount : BigInt(amount?.toString() || '0');
}

export async function handleBlock(block: SubstrateBlock): Promise<void> {
  // Do something with each block handler here
}

export async function handleCall(extrinsic: SubstrateExtrinsic): Promise<void> {
  // Do something with a call handler here
}

export async function handleEvent(event: SubstrateEvent): Promise<void> {
  logger.info(
    `New transfer event found at block ${event.block.block.header.number.toString()}`,
  );

  // Extract data from the event
  const {
    event: {
      data: [from, to, amount],
    },
  } = event;

  // Convert to the required types
  const blockNumber: BlockNumber = event.block.block.header.number.toNumber();
  const fromAccountId: AccountId = extractAccountId(from);
  const toAccountId: AccountId = extractAccountId(to);
  const transferAmount: Balance = convertToBalance(amount);

  const fromAccount = await checkAndGetAccount(fromAccountId, blockNumber);
  const toAccount = await checkAndGetAccount(toAccountId, blockNumber);

  // Create the new transfer entity
  const transfer = Transfer.create({
    id: `${blockNumber}-${event.idx}`,
    blockNumber,
    date: event.block.timestamp,
    fromId: fromAccount.id,
    toId: toAccount.id,
    amount: transferAmount,
  });

  fromAccount.lastTransferBlock = blockNumber;
  toAccount.lastTransferBlock = blockNumber;

  await Promise.all([fromAccount.save(), toAccount.save(), transfer.save()]);
}

async function checkAndGetAccount(
  id: AccountId,
  blockNumber: BlockNumber,
): Promise<Account> {
  const accountId = id.toLowerCase();
  let account = await Account.get(accountId);
  if (!account) {
    // We couldn't find the account
    account = Account.create({
      id: accountId,
      publicKey: accountId, // Use the account ID as public key identifier
      firstTransferBlock: blockNumber,
    });
  }
  return account;
}
