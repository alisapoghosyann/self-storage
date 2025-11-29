import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { envVar } from '@/config';

@Injectable()
export class AddressService {
  private readonly baseUrl = 'https://us-street.api.smartystreets.com';

  constructor(private readonly httpService: HttpService) {}

  async verifyAddress(
    address: string,
    city?: string,
    state?: string,
    zipcode?: string
  ) {
    const url = `${this.baseUrl}/street-address?auth-id=${envVar.SMARTY.authId}&auth-token=${envVar.SMARTY.authToken}`;
    const params = { street: address, city, state, zipcode };

    try {
      const response: any = await firstValueFrom(
        this.httpService.get(url, { params })
      );

      console.log(response);
      return response.data;
    } catch (error: any) {
      throw new HttpException(
        error.response?.data || 'Address verification failed',
        HttpStatus.BAD_REQUEST
      );
    }
  }

  async autocompleteAddress(query: string) {
    //   const url = `https://us-autocomplete-pro.api.smartystreets.com/lookup?auth-id=${envVar.SMARTY.authId}&auth-token=${envVar.SMARTY.authToken}&search=${query}`;

    //   try {
    //     const response: any = await firstValueFrom(this.httpService.get(url));
    //     return response.data;
    //   } catch (error: any) {
    //     throw new HttpException(
    //       error.response?.data || 'Address autocomplete failed',
    //       HttpStatus.BAD_REQUEST
    //     );
    //   }
    // }

    //     {
    //     street_line: string;
    //     secondary: string;
    //     city: string;
    //     state: string;
    //     zipcode: string;
    //     entries: number;
    // }
    return {
      suggestions: [
        {
          street_line: '1234 Main Street',
          city: 'Springfield',
          state: 'IL',
          zipcode: '62701',
          country: 'USA',
          secondary: '1234 Main Street, Springfield, IL 62701, USA',
        },
        {
          street_line: '5678 Elm Avenue',
          city: 'Boulder',
          state: 'CO',
          zipcode: '80301',
          country: 'USA',
          secondary: '5678 Elm Avenue, Boulder, CO 80301, USA',
        },
        {
          street_line: '910 Oak Lane',
          city: 'Austin',
          state: 'TX',
          zipcode: '78701',
          country: 'USA',
          secondary: '910 Oak Lane, Austin, TX 78701, USA',
        },
        {
          street_line: '246 Pine Road',
          city: 'Seattle',
          state: 'WA',
          zipcode: '98101',
          country: 'USA',
          secondary: '246 Pine Road, Seattle, WA 98101, USA',
        },
        {
          street_line: '1357 Cedar Court',
          city: 'Miami',
          state: 'FL',
          zipcode: '33101',
          country: 'USA',
          secondary: '1357 Cedar Court, Miami, FL 33101, USA',
        },
      ],
    };
  }
}
