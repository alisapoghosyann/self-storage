import { AnvilWebhookData } from '@/anvil/interfaces/webhook.interface';
import { DataHandlerService } from '@/data-handler/data-handler.service';
import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { ESigner } from './entities/e-signature/e-signers.entity';
import { ESignature } from './entities/e-signature/e-signature.entity';
import { CompanyFile } from '@/data-handler/entities/company-file.entity';
import { ConfigService } from '@nestjs/config';
import AdmZip from 'adm-zip';

@Injectable()
export class ESignatureService {
  private anvilApiKey: string;

  constructor(
    private readonly dataHandlerService: DataHandlerService,
    private readonly configService: ConfigService
  ) {
    this.anvilApiKey =
      process.env.NODE_ENV !== 'production'
        ? (configService.get('ANVIL.devKey') as string)
        : (configService.get('ANVIL.prodKey') as string);
  }

  async setESignature(
    data: AnvilWebhookData,
    action: 'etchPacketComplete' | 'signerComplete' | 'signerUpdateStatus'
  ) {
    const rentalAndTenantIds = data.signers.map((signer) => {
      const [timestampInfo, tenantId, rentalId] = signer.aliasId.split('_');
      return { tenantId: Number(tenantId), rentalId: Number(rentalId) };
    });

    if (action === 'signerUpdateStatus') {
      try {
        let signer = await ESigner.findOne({
          where: { eSignerId: +rentalAndTenantIds[0].tenantId },
        });

        if (!signer) {
          signer = await ESigner.create({
            eSignerEmail: data.signers[0].email,
            eSignerStatus: data.status,
            eSignerId: +rentalAndTenantIds[0].tenantId,
          });
        }

        const existingSignature = await ESignature.findOne({
          where: {
            eSignerId: signer.id,
            rentalId: +rentalAndTenantIds[0].rentalId,
          },
        });

        if (!existingSignature) {
          const signature = await ESignature.create({
            eSignerId: signer.id,
            rentalId: +rentalAndTenantIds[0].rentalId,
            eSignatureProvider: 'Anvil',
            eSignatureRequestId: data.eid,
            isCompleted: false,
          });
        } else {
          existingSignature.update({
            eSignatureRequestId: data.eid,
            isCompleted: false,
          });
        }
      } catch (error) {
        console.log(error, 'ERROR');
      }
    }

    if (action === 'etchPacketComplete') {
      try {
        if (data.downloadZipURL) {
          try {
            const encodedToken = Buffer.from(
              this.anvilApiKey,
              'ascii'
            ).toString('base64');

            const responseObject = await axios.get(
              `https://app.useanvil.com/api/document-group/${data.documentGroup.eid}.zip`,
              {
                headers: {
                  Authorization: `Basic ${encodedToken}`,
                },
                responseType: 'arraybuffer',
              }
            );

            const zip = new AdmZip(responseObject.data);
            const zipEntries = zip.getEntries();

            for (const entry of zipEntries) {
              if (entry.entryName === 'example.pdf') {
                const uploadDocName =
                  await this.dataHandlerService.uploadVerifiedDocument(
                    entry.getData(),
                    +rentalAndTenantIds[0].rentalId
                  );
              }
            }
          } catch (error) {
            console.log('error during fetching zip file', error);
          }
        }

        let existingSigner = await ESigner.findOne({
          where: { eSignerId: +rentalAndTenantIds[0].tenantId },
        });

        if (!existingSigner) {
          existingSigner = await ESigner.create({
            eSignerEmail: data.signers[0].email,
            eSignerStatus: 'completed',
            eSignerId: +rentalAndTenantIds[0].tenantId,
          });
        }

        const existingSignature = await ESignature.findOne({
          where: {
            eSignerId: existingSigner.id,
            rentalId: +rentalAndTenantIds[0].rentalId,
          },
        });

        if (!existingSignature) {
          await ESignature.create({
            eSignerId: existingSigner.id,
            rentalId: +rentalAndTenantIds[0].rentalId,
            eSignatureProvider: 'Anvil',
            eSignatureRequestId: data.eid,
            isCompleted: true,
          });
        } else {
          existingSignature.update({
            eSignatureRequestId: data.eid,
            isCompleted: true,
          });
        }
      } catch (error) {}
    }

    return {
      message: 'E-Signature data updated',
    };
  }

  async getRentalVerifiedDoc(rentalId: number) {
    const eSigner = await ESigner.findOne({
      include: [
        {
          model: ESignature,
          where: { rentalId },
        },
      ],
    });

    if (eSigner && eSigner.eSignature && eSigner.eSignature[0].isCompleted) {
      const docFileData = await CompanyFile.findOne({
        where: { modelName: 'verified_doc', modelId: rentalId },
      });

      return {
        ...eSigner.toJSON(),
        verifiedDocName: docFileData?.fileName,
      };
    }

    return eSigner;
  }
}
