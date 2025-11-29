import { envVar } from '@/config';
import { Injectable } from '@nestjs/common';
import Anvil from '@anvilco/anvil';
import crypto from 'crypto';
import { constants } from 'crypto';
import { AnvilWebhookData } from './interfaces/webhook.interface';
import { getCustomTimestamp } from '@/common';
import { ESignatureService } from '@/tenant/e-signature.service';
import fs from 'node:fs';
import path from 'node:path';

@Injectable()
export class AnvilService {
  private anvilClient: Anvil;
  private encryptPrivateKey: string;

  constructor(private readonly eSignatureService: ESignatureService) {
    this.anvilClient = new Anvil({
      apiKey: envVar.ANVIL.devKey,
    });
    this.encryptPrivateKey = envVar.ANVIL.privCryptKey
      .split(String.raw`\n`)
      .join('\n');
  }

  async uploadPdfToAnvil(
    pdfBuffer: Buffer,
    signer: { name: string; email: string },
    {
      x,
      y,
      height,
      width,
      page,
    }: { x: number; y: number; width: number; height: number; page: number },
    rentalId: number,
    tenantId: number
  ) {
    const pdfBase64 = pdfBuffer.toString('base64');

    // fs.writeFile(path.join(path.resolve(), 'simple.pdf'), pdfBuffer, (err) => {
    //   if (err) {
    //     console.log(err);
    //   }
    // });

    const customTimestamp = getCustomTimestamp();

    const variables = {
      isDraft: false,
      isTest: true,
      name: 'Test Document for Signing',
      signatureEmailSubject: 'TEST: Please Sign the Document',
      signatureEmailBody: 'This is a test. Click below to sign.',
      files: [
        {
          id: 'testForSignature',
          title: 'Test Document',
          file: {
            data: pdfBase64,
            filename: 'example.pdf',
            mimetype: 'application/pdf',
          },
          fields: [
            {
              id: 'signature',
              type: 'signature',
              rect: { x, y: 1386 - y - height, height, width },
              pageNum: 0,
            },
          ],
        },
      ],
      signers: [
        {
          id: `signer-${customTimestamp}_${tenantId}_${rentalId}`,
          name: signer.name,
          email: signer.email,
          signerType: 'embedded',
          fields: [
            {
              fileId: 'testForSignature',
              fieldId: 'signature',
            },
          ],
        },
      ],
    };

    try {
      const result = await this.anvilClient.createEtchPacket({ variables });
      const etchPacketId = result?.data?.data?.createEtchPacket?.eid;
      const signerEid =
        result?.data?.data?.createEtchPacket?.documentGroup?.signers?.[0]?.eid;

      if (!etchPacketId) {
        throw new Error('Etch Packet ID is missing');
      }

      if (!signerEid) {
        throw new Error('Signer ID is missing');
      }

      const signerResponse = await this.anvilClient.generateEtchSignUrl({
        variables: {
          eid: etchPacketId,
          signerEid: signerEid,
          clientUserId: signer.email,
          webhookUrl: `${envVar.CLIENT_HOST}:${envVar.CLIENT_PORT}/anvil/webhook`,
        },
      });

      return {
        ...signerResponse,
      };
    } catch (error: unknown) {
      if (error) return { error: 'Failed to upload to Anvil' };
    }
    return 'end';
  }

  decryptAES(key: string, message: string) {
    const textParts: any = message.split(':');
    const iv = Buffer.from(textParts.shift(), 'hex');
    const encryptedText = Buffer.from(textParts.join(':'), 'hex');
    const decipher = crypto.createDecipheriv(
      'aes-256-cbc',
      Buffer.from(key, 'hex'),
      iv
    );
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  }

  decryptRSA(message: string) {
    const index = message.indexOf(':');
    const encAesKey = message.slice(0, index);
    const encryptedMessage = message.slice(index + 1);

    const enc = crypto.privateDecrypt(
      {
        key: this.encryptPrivateKey as string,
        padding: constants.RSA_PKCS1_OAEP_PADDING,
      },
      Buffer.from(encAesKey, 'base64')
    );

    const aesKey = enc.toString();
    return this.decryptAES(aesKey, encryptedMessage);
  }

  async handleWebhook({
    data,
    action,
  }: {
    action: 'signerUpdateStatus' | 'signerComplete' | 'etchPacketComplete';
    data: AnvilWebhookData;
  }): Promise<void> {
    if (data) {
      try {
        await this.eSignatureService.setESignature(data, action);
      } catch (error) {}
    }
  }

  verifyAnvilToken(token: string): boolean {
    return token === envVar.ANVIL.webhookToken;
  }
}
