<?php

namespace App\Support;

use App\Http\Requests\StoreOrderRequest;
use Dedoc\Scramble\Support\Generator\OpenApi;
use Dedoc\Scramble\Support\Generator\Operation;
use Dedoc\Scramble\Support\Generator\Parameter;
use Dedoc\Scramble\Support\Generator\RequestBodyObject;
use Dedoc\Scramble\Support\Generator\Response;
use Dedoc\Scramble\Support\Generator\Schema;
use Dedoc\Scramble\Support\Generator\SecurityRequirement;
use Dedoc\Scramble\Support\Generator\Types\BooleanType;
use Dedoc\Scramble\Support\Generator\Types\IntegerType;
use Dedoc\Scramble\Support\Generator\Types\ObjectType;
use Dedoc\Scramble\Support\Generator\Types\StringType;
use Dedoc\Scramble\Support\Generator\Types\Type;

/**
 * What Scramble cannot read from the code. Only used while exporting (Scramble
 * is a dev dependency). Keep in step with the controllers and routes.
 */
class OpenApiExtras
{
    public static function apply(Operation $operation, string $path): void
    {
        $route = strtolower($operation->method).' '.trim($path, '/');

        if ($route === 'post orders' || $route === 'get orders/{order_number}') {
            self::optionalToken($operation);
        }

        if ($route === 'delete auth/account') {
            self::passwordInBody($operation);
        }

        if (str_starts_with($route, 'get ')) {
            self::queryParameters($operation, trim($path, '/'));
        }
    }

    /**
     * StoreOrderRequest requires the email only from guests, but the exporter has
     * no signed-in user, so it would mark it required for everyone.
     */
    public static function emailIsOptionalWithToken(OpenApi $openApi): void
    {
        $type = $openApi->components->getSchema(StoreOrderRequest::class)->type;

        if ($type instanceof ObjectType) {
            $type->setRequired(array_values(array_diff($type->required, ['customer_email'])));
            $type->getProperty('customer_email')->setDescription('Required for guests (no bearer token).');
        }
    }

    /** Public, but a bearer token is honoured and an invalid one is refused. */
    private static function optionalToken(Operation $operation): void
    {
        $operation->security = [new SecurityRequirement([]), new SecurityRequirement('http')];

        $error = (new ObjectType)->addProperty('message', new StringType)->setRequired(['message']);

        $operation->addResponse(
            Response::make(401)
                ->setDescription('A bearer token was sent and is invalid or expired')
                ->setContent('application/json', Schema::fromType($error)),
        );
    }

    /** Scramble lists a DELETE request's fields as query parameters. */
    private static function passwordInBody(Operation $operation): void
    {
        $operation->parameters = [];

        $body = (new ObjectType)->addProperty('password', new StringType)->setRequired(['password']);

        $operation->addRequestBodyObject(
            RequestBodyObject::make()->required()->setContent('application/json', Schema::fromType($body)),
        );
    }

    /** Parameters read with `$request->query()`. */
    private static function queryParameters(Operation $operation, string $path): void
    {
        $string = fn () => new StringType;
        $page = fn () => new IntegerType;
        $date = fn () => (new StringType)->format('date');
        $oneOf = fn (array $values) => fn () => (new StringType)->enum($values);
        $statuses = array_column(\App\Enums\OrderStatus::cases(), 'value');

        $parameters = match ($path) {
            'products' => ['category' => $string, 'q' => $string, 'sort' => $oneOf(['newest']), 'page' => $page],
            'admin/products' => [
                'status' => $oneOf(['active', 'inactive']), 'category' => $string, 'q' => $string, 'page' => $page,
            ],
            'admin/categories' => ['with_trashed' => fn () => new BooleanType, 'page' => $page],
            'admin/orders' => ['status' => $oneOf($statuses), 'from' => $date, 'to' => $date, 'page' => $page],
            'my/orders' => ['page' => $page],
            // Required for guests; ignored for a signed-in customer.
            'orders/{order_number}' => ['email' => fn () => (new StringType)->format('email')],
            default => [],
        };

        foreach ($parameters as $name => $type) {
            $operation->addParameters([self::query($name, $type())]);
        }
    }

    private static function query(string $name, Type $type): Parameter
    {
        return Parameter::make($name, 'query')->setSchema(Schema::fromType($type));
    }
}
