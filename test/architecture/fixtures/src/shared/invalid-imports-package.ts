// INVALID: the shared kernel must not depend on npm packages.
import { Injectable } from '@nestjs/common';

export const value = Injectable;
