import { ConflictException, Injectable } from '@nestjs/common';
import { Facility } from '@/facility/entities/facilities.entity';
import { WorkingHours } from '@/facility/entities/working_hours.entity';
import { SocialMedia } from '@/facility/entities/social_media.entity';
import { PersonalInformationService } from '@/personal-information/personal-information.service';
import { UnitSize } from '@/unit/entities/unit_size.entity';
import { FacilityUnitSize } from '@/unit/entities/facility_unit_sizes.entity';
import { UnitDimension } from '@/unit/entities/unit_dimensions.entity';
import { UnitDimensionsFacility } from '@/unit/entities/unit_dimensions_facilities.entity';
import { InsuranceCompany } from '@/insurance/entities/insurance_companies.entity';
import { FacilityInsurance } from '@/insurance/entities/facility_insurance_companies.entity';
import { InsuranceCompanyTiers } from '@/insurance/entities/insurance_company_tiers.entity';
import { Pricing } from '@/pricing/entities/pricing.entity';
import { PricingGroup } from '@/pricing/entities/pricing_group.entity';
import { FacilityPricing } from '@/pricing/entities/facility_pricing.entity';
import { StorageUnit } from '@/unit/entities/storage_units.entity';
import { UnitFilters } from '@/unit/entities/unit_filters.entity';
import { Merchandises } from '@/merchandise/entities/merchandises.entity';
import { FacilityMerchandise } from '@/merchandise/entities/facility_merchandises.entity';
import { StorageUnitPackage } from '@/package/entities/package.entity';
import { UnitPackageType } from '@/package/entities/package_type.entity';
import { UnitPackage } from '@/package/entities/unit_package.entity';
import { PackageTypeFeatures } from '@/package/entities/package_type_features.entity';
import { Website } from '@/website/entities/website.entity';
import { FacilityWebsite } from '@/website/entities/facility_website.entity';
import {
  PersonalInfoModelTypeEnum,
  PersonalInfoTypeEnum,
} from '@/personal-information/interfaces/company-info.interface';

@Injectable()
export class FacilitySeederService {
  constructor(
    private readonly personalInformationService: PersonalInformationService
  ) {}

  public async seedFacilities() {
    const facilityNames = [
      'Crimson',
      'Azure',
      'Emerald',
      'Amethyst',
      'Teal',
      'Coral',
      'Indigo',
      'Saffron',
      'Turquoise',
      'Vermilion',
      'Lavender',
      'Chartreuse',
      'Cerulean',
      'Maroon',
      'Ochre',
      'Periwinkle',
      'Fuchsia',
      'Cobalt',
      'Salmon',
      'Sepia',
    ];

    const address = {
      country: 'USA',
      state: 'California',
      city: 'Los Angeles',
      streetAddress: '1234 Elm Street',
      postalCode: '90001',
    };

    const social = {
      name: 'Facebook',
      url: 'https://facebook.com/facilitypage',
    };
    const phoneNumber = { phoneNumber: '1111111111', phoneCountryCode: '+1' };
    const hours = {
      weekday: 'MON',
      from: '09:00',
      to: '18:00',
    };
    for (const name of facilityNames) {
      const facilityIsExist = await Facility.findOne({ where: { name } });
      if (!facilityIsExist) {
        const facility = await Facility.create({
          name,
          landingPageImageUrl: null,
          facilityLogoImageUrl: null,
        }).catch((error) => {
          throw new ConflictException(
            `Failed to create facility: ${error.message}`
          );
        });

        await this.personalInformationService.createPersonalInformation(
          PersonalInfoModelTypeEnum.facility,
          facility.id,
          address,
          PersonalInfoTypeEnum.address
        );

        await this.personalInformationService.createPersonalInformation(
          PersonalInfoModelTypeEnum.facility,
          facility.id,
          phoneNumber,
          PersonalInfoTypeEnum.phone
        );

        WorkingHours.create({
          weekday: hours.weekday,
          from: hours.from,
          to: hours.to,
          facilityId: facility.id,
        }).catch((error) => {
          throw new ConflictException(
            `Failed to create working hours: ${error.message}`
          );
        });

        SocialMedia.create({
          name: social.name,
          url: social.url,
          facilityId: facility.id,
        }).catch((error) => {
          throw new ConflictException(
            `Failed to create social media: ${error.message}`
          );
        });
      }
    }
  }

  public async seedUnitSizes() {
    const unitSizes = [
      {
        name: 'Extra Small',
        min_size_sqft: 0,
        max_size_sqft: 500,
        facilityIds: [
          1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
        ],
      },
      {
        name: 'Small',
        min_size_sqft: 500,
        max_size_sqft: 1000,
        facilityIds: [
          1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
        ],
      },
      {
        name: 'Middle',
        min_size_sqft: 1000,
        max_size_sqft: 1500,
        facilityIds: [
          1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
        ],
      },
      {
        name: 'Large',
        min_size_sqft: 1500,
        max_size_sqft: 2000,
        facilityIds: [
          1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
        ],
      },
      {
        name: 'Extra Large',
        min_size_sqft: 2000,
        max_size_sqft: 5000,
        facilityIds: [
          1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
        ],
      },
    ];

    for (const unitSizeData of unitSizes) {
      const [unitSize] = await UnitSize.findOrCreate({
        where: { name: unitSizeData.name },
        defaults: {
          min_size_sqft: unitSizeData.min_size_sqft,
          max_size_sqft: unitSizeData.max_size_sqft,
        },
      });

      for (const facilityId of unitSizeData.facilityIds) {
        await FacilityUnitSize.findOrCreate({
          where: {
            facilityId,
            unitSizeId: unitSize.id,
          },
        });
      }
    }
  }

  public async seedWebsites() {
    const websiteData = {
      url: 'http://localhost:3001',
      recipientEmail: 'example@test.com',
      senderEmail: 'example@test.com',
      faviconImage: '1745396306499_nature.jpg',
      facilityIds: Array.from({ length: 20 }, (_, i) => i + 1),
    };

    const [website] = await Website.findOrCreate({
      where: { url: websiteData.url },
      defaults: {
        url: websiteData.url,
        recipientEmail: websiteData.recipientEmail,
        senderEmail: websiteData.senderEmail,
        faviconImage: websiteData.faviconImage,
      },
    });

    for (const [index, facilityId] of websiteData.facilityIds.entries()) {
      await FacilityWebsite.findOrCreate({
        where: { facilityId, websiteId: website.id },
        defaults: { defaultFacility: index === 0 },
      });
    }
  }

  public async seedUnitDimensions() {
    const unitDimensions = Array.from({ length: 20 }, () => ({
      x: Math.floor(Math.random() * 100 + 1),
      y: Math.floor(Math.random() * 100 + 1),
      z: Math.floor(Math.random() * 100 + 1),
      facilityIds: Array.from({ length: 20 }, (_, j) => j + 1),
    }));

    for (const dimensionData of unitDimensions) {
      const [unitDimension] = await UnitDimension.findOrCreate({
        where: { x: dimensionData.x, y: dimensionData.y, z: dimensionData.z },
        defaults: {
          x: dimensionData.x,
          y: dimensionData.y,
          z: dimensionData.z,
        },
      });

      for (const facilityId of dimensionData.facilityIds) {
        await UnitDimensionsFacility.findOrCreate({
          where: {
            facilityId,
            unitDimensionsId: unitDimension.id,
          },
        });
      }
    }
  }

  public async seedInsurances() {
    const insurances = Array.from({ length: 20 }, (_, i) => ({
      name: `Example Insurance ${i + 1}`,
      tiers: Array.from({ length: Math.floor(Math.random() * 3) + 1 }, () => ({
        coverageAmount: (Math.floor(Math.random() * 9000) + 1000).toString(),
        premiumAmount: (Math.floor(Math.random() * 500) + 100).toString(),
        coveragePercentage: (Math.floor(Math.random() * 100) + 1).toString(),
      })),
      facilityIds: Array.from(
        new Set(
          Array.from(
            { length: Math.floor(Math.random() * 20) + 1 },
            () => Math.floor(Math.random() * 20) + 1
          )
        )
      ),
    }));

    for (const insuranceData of insurances) {
      const [insurance] = await InsuranceCompany.findOrCreate({
        where: { name: insuranceData.name },
        defaults: { name: insuranceData.name, isActive: true },
      });

      const facilityPromises = insuranceData.facilityIds.map((facilityId) =>
        FacilityInsurance.findOrCreate({
          where: { facilityId, insuranceCompanyId: insurance.id },
          defaults: {
            facilityId,
            insuranceCompanyId: insurance.id,
            isCompanyDefault: false,
          },
        })
      );

      const tierPromises = insuranceData.tiers.map((tier) =>
        InsuranceCompanyTiers.findOrCreate({
          where: {
            insuranceCompanyId: insurance.id,
            coverageAmount: tier.coverageAmount,
            premiumAmount: tier.premiumAmount,
            coveragePercentage: tier.coveragePercentage,
          },
          defaults: {
            insuranceCompanyId: insurance.id,
            coverageAmount: tier.coverageAmount,
            premiumAmount: tier.premiumAmount,
            coveragePercentage: tier.coveragePercentage,
          },
        })
      );

      await Promise.all([...facilityPromises, ...tierPromises]);
    }
  }

  public async seedPricing() {
    const pricingGroups = Array.from({ length: 20 }, (_, i) => ({
      name: `Unit ${String.fromCharCode(65 + i)}`,
      basePrice: Math.floor(Math.random() * (10000 - 100) + 100),
      pricingItems: Array.from(
        { length: Math.floor(Math.random() * 3) + 1 },
        () => ({
          price: Math.floor(Math.random() * (10000 - 100) + 100),
          currency: 'USD',
          pricingPeriod: Math.random() > 0.5 ? 'Monthly' : 'Annual',
          pricingPlatform: 'web',
        })
      ),
      facilityIds: Array.from(
        new Set(
          Array.from(
            { length: Math.floor(Math.random() * 20) + 1 },
            () => Math.floor(Math.random() * 20) + 1
          )
        )
      ),
    }));

    for (const pricingData of pricingGroups) {
      const [pricingGroup] = await PricingGroup.findOrCreate({
        where: { name: pricingData.name },
        defaults: { name: pricingData.name, basePrice: pricingData.basePrice },
      });

      const pricingPromises = pricingData.pricingItems.map((item) =>
        Pricing.findOrCreate({
          where: {
            pricingGroupId: pricingGroup.id,
            price: item.price,
            currency: item.currency,
            pricingPeriod: item.pricingPeriod,
            pricingPlatform: item.pricingPlatform,
          },
          defaults: {
            pricingGroupId: pricingGroup.id,
            price: item.price,
            currency: item.currency,
            pricingPeriod: item.pricingPeriod,
            pricingPlatform: item.pricingPlatform,
          },
        })
      );

      const facilityPromises = pricingData.facilityIds.map((facilityId) =>
        FacilityPricing.findOrCreate({
          where: { facilityId, pricingGroupId: pricingGroup.id },
          defaults: {
            facilityId,
            pricingGroupId: pricingGroup.id,
          },
        })
      );

      await Promise.all([...facilityPromises, ...pricingPromises]);
    }
  }

  public async seedUnits() {
    const units = Array.from({ length: 40 }, (_, i) => ({
      name: this.generateUnitName(i),
      facilityId: Math.floor(Math.random() * 20) + 1,
      pricingGroupId: Math.floor(Math.random() * 20) + 1,
      unitDimensionsId: Math.floor(Math.random() * 20) + 1,
      rentable: true,
      rentableReason: 'Available for leasing',
      doorWidth: Math.floor(Math.random() * 10) + 1,
      doorHeight: Math.floor(Math.random() * 10) + 1,
      filters: [
        {
          filterId: 1,
          selectedOptions: Array.from(
            { length: Math.floor(Math.random() * 12) + 1 },
            () => Math.floor(Math.random() * 12) + 1
          ),
        },
        {
          filterId: 2,
          selectedOptions: [Math.floor(Math.random() * 2) + 13],
        },
      ],
    }));

    for (const unitData of units) {
      const unit = await StorageUnit.create({
        name: unitData.name,
        facilityId: unitData.facilityId,
        pricingGroupId: unitData.pricingGroupId,
        unitDimensionsId: unitData.unitDimensionsId,
        rentable: unitData.rentable,
        rentableReason: unitData.rentableReason,
        doorWidth: unitData.doorWidth,
        doorHeight: unitData.doorHeight,
      });

      for (const filter of unitData.filters) {
        for (const option of filter.selectedOptions) {
          await UnitFilters.findOrCreate({
            where: {
              filterId: filter.filterId,
              unitId: unit.id,
              optionId: option,
            },
          });
        }
      }
    }
  }

  public async seedMerchandises() {
    const merchandises = Array.from({ length: 40 }, (_, i) => ({
      name: `Item ${i + 1}`,
      facilityData: Array.from(
        { length: Math.floor(Math.random() * 20) + 1 },
        () => ({
          facilityId: Math.floor(Math.random() * 20) + 1,
          price: Math.floor(Math.random() * (10000 - 100) + 100),
          inventory: Math.floor(Math.random() * 100) + 1,
        })
      ),
    }));

    for (const merchandiseData of merchandises) {
      const [merchandise] = await Merchandises.findOrCreate({
        where: { name: merchandiseData.name },
        defaults: {
          name: merchandiseData.name,
          merchandiseImageUrl: '1745396306499_nature.jpg',
        },
      });

      await Promise.all(
        merchandiseData.facilityData.map(({ facilityId, price, inventory }) =>
          FacilityMerchandise.findOrCreate({
            where: {
              facilityId,
              merchandiseId: merchandise.id,
            },
            defaults: {
              facilityId,
              inventory,
              price: Math.floor(Number(price) * 100),
              merchandiseId: merchandise.id,
            },
          })
        )
      );
    }
  }

  public async seedPackages() {
    const merchandises = Array.from({ length: 40 }, (_, i) => ({
      name: `Item ${i + 1}`,
      unitDimensionId: Math.floor(Math.random() * 20) + 1,
      facilityId: Math.floor(Math.random() * 20) + 1,
      packageImage: '1745396306499_nature.jpg',
      types: Array.from({ length: Math.floor(Math.random() * 3) + 1 }, () => ({
        name: `Type ${Math.floor(Math.random() * 1000)}`,
        exampleUnitId: Math.floor(Math.random() * 39) + 1,
        price: Math.floor(Math.random() * (10000 - 100) + 100),
        units: Array.from(
          { length: Math.floor(Math.random() * 20) + 1 },
          () => Math.floor(Math.random() * 39) + 1
        ),
        features: Array.from(
          { length: Math.floor(Math.random() * 12) + 1 },
          () => Math.floor(Math.random() * 12) + 1
        ),
      })),
    }));

    for (const merchandiseData of merchandises) {
      const unitPackage = await StorageUnitPackage.create({
        name: merchandiseData.name,
        unitDimensionId: merchandiseData.unitDimensionId,
        facilityId: merchandiseData.facilityId,
        packageImage: merchandiseData.packageImage,
      });

      for (const type of merchandiseData.types) {
        const packageType = await UnitPackageType.create({
          name: type.name,
          price: type.price,
          exampleUnitId: type.exampleUnitId,
          unitPackageId: unitPackage.id,
        });

        await Promise.all(
          type.units.map((unitId) =>
            UnitPackage.create({
              packageTypeId: packageType.id,
              unitId,
            })
          )
        );

        await Promise.all(
          type.features.map((optionId) =>
            PackageTypeFeatures.create({
              packageTypeId: packageType.id,
              optionId,
            })
          )
        );
      }
    }
  }

  private generateUnitName(index: number): string {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (index < 26) {
      return `Unit ${letters[index]}`;
    } else {
      const firstLetter = letters[Math.floor((index - 26) / 26)];
      const secondLetter = letters[(index - 26) % 26];
      return `Unit ${firstLetter}${secondLetter}`;
    }
  }
}
